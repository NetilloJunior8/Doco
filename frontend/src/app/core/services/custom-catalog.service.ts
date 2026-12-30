import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, retry, switchMap, tap, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GarmentCondition, ProductDetail, StyleEra } from '../models/catalog.models';
import { idbGet, idbSet } from '../utils/catalog-idb';
import { AuthService } from './auth.service';
import { FALLBACK_PRODUCTS } from './catalog.fallback.data';
import { DEFAULT_SITE_BACKGROUND, SiteBackgroundConfig, ThemeService } from './theme.service';

const STORAGE_KEY = 'thedocoo_custom_products_v1';
const OVERRIDES_KEY = 'thedocoo_catalog_overrides_v1';
const HIDDEN_SKUS_KEY = 'thedocoo_hidden_skus_v1';
const ADMIN_OPTIONS_KEY = 'thedocoo_admin_options_v1';
const ADMIN_OPTIONS_SKU = '__ADMIN_OPTIONS__';
const FALLBACK_SKU_SET = new Set(FALLBACK_PRODUCTS.map((p) => p.sku));

export interface ProductOverride {
  stock?: number;
  priceMxn?: number;
  sizeLabel?: string;
}

export interface AdminCatalogOptions {
  categories: string[];
  brands: string[];
  eras: string[];
  conditions: string[];
  accessoryGroups: string[];
  siteBackground?: SiteBackgroundConfig;
}

export const DEFAULT_ADMIN_OPTIONS: AdminCatalogOptions = {
  categories: [
    'Playeras Gráficas',
    'Camisas & Garage',
    'Outerwear & Chamarras',
    'Sudaderas & Crewnecks',
    'Sin Mangas & Muscle',
    'Pantalones & Denim',
    'Accesorios'
  ],
  brands: [
    'Ed Hardy',
    'Diesel',
    'Harley-Davidson',
    'Southpole',
    'Nike',
    'Polo Ralph Lauren',
    'Vans',
    'Vintage'
  ],
  eras: ['VINTAGE', 'Y2K', 'STREETWEAR', 'WORKWEAR', 'ARCHIVE'],
  conditions: ['MINT 9/10', 'VINTAGE 8/10', 'DEADSTOCK', 'NUEVA 10/10', 'DISTRESSED'],
  accessoryGroups: ['Cinturones', 'Gorras', 'Lentes', 'Vinilos', 'Discos CD', 'Bolsas', 'Joyería'],
  siteBackground: { ...DEFAULT_SITE_BACKGROUND }
};

export type SyncStatus = 'synced' | 'syncing' | 'local-only' | 'error';

interface SupabaseMetaRow {
  sku: string;
  stock: number | null;
  price_mxn: number | null;
  size_label: string | null;
  hidden: boolean;
  updated_at?: string;
}

interface SupabaseCustomRow {
  sku: string;
  hidden: boolean;
  custom_product_json: unknown;
  updated_at?: string;
}

interface SupabaseSummaryRow {
  sku: string;
  hidden: boolean;
  updated_at?: string;
  id?: string | number | null;
  title?: string | null;
  slug?: string | null;
  priceMxn?: string | number | null;
  stock?: string | number | null;
  sizeLabel?: string | null;
  styleEra?: string | null;
  conditionGrade?: string | null;
  itemKind?: string | null;
  accessoryGroup?: string | null;
  catName?: string | null;
  catSlug?: string | null;
  brandName?: string | null;
  brandSlug?: string | null;
  gridThumbUrl?: string | null;
  frontImg?: string | null;
}

const IDB_SUMMARIES_KEY = 'custom_summaries_v2';
const MAX_FULL_DETAIL_CACHE = 30;
const MAX_CUSTOM_ITEMS = 250;
const IDLE_PAUSE_MS = 8 * 60 * 1000;
const PROJECTION_FIELDS =
  'sku,hidden,updated_at,' +
  'id:custom_product_json->>id,' +
  'title:custom_product_json->>title,' +
  'slug:custom_product_json->>slug,' +
  'priceMxn:custom_product_json->>priceMxn,' +
  'stock:custom_product_json->>stock,' +
  'sizeLabel:custom_product_json->>sizeLabel,' +
  'styleEra:custom_product_json->>styleEra,' +
  'conditionGrade:custom_product_json->>conditionGrade,' +
  'itemKind:custom_product_json->>itemKind,' +
  'accessoryGroup:custom_product_json->>accessoryGroup,' +
  'catName:custom_product_json->category->>name,' +
  'catSlug:custom_product_json->category->>slug,' +
  'brandName:custom_product_json->brand->>name,' +
  'brandSlug:custom_product_json->brand->>slug,' +
  'gridThumbUrl:custom_product_json->>gridThumbUrl';

interface IdbSummariesCache {
  items: ProductDetail[];
  timestamps: Record<string, string>;
  optionsUpdatedAt: string;
}

/**
 * Real-time catalog synchronization backed directly by Supabase PostgreSQL + RLS.
 * Uses 2-tier delta sync (tiny ~2 KB metadata polls + on-demand custom garment fetch)
 * plus write-lock guards and proactive single-flight JWT refresh so published garments
 * save reliably and never disappear.
 */
@Injectable({ providedIn: 'root' })
export class CustomCatalogService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);

  readonly customProducts = signal<ProductDetail[]>(this.loadFromStorage());
  readonly overrides = signal<Record<string, ProductOverride>>(this.loadOverrides());
  readonly hiddenSkus = signal<string[]>(this.loadHiddenSkus());
  readonly adminOptions = signal<AdminCatalogOptions>(this.loadAdminOptions());
  readonly isSyncedWithServer = signal<boolean>(false);
  readonly syncStatus = signal<SyncStatus>('syncing');
  readonly syncMessage = signal<string>('Conectando con Supabase...');

  private readonly tableUrl = `${environment.supabaseUrl}/rest/v1/catalog_overrides`;

  readonly allEffectiveProducts = computed<ProductDetail[]>(() => {
    const map = this.overrides();
    const hidden = new Set(this.hiddenSkus());
    const customSkus = new Set(this.customProducts().map((p) => p.sku));
    const fallbackFiltered = FALLBACK_PRODUCTS.filter((p) => !customSkus.has(p.sku));
    const combined = [...this.customProducts(), ...fallbackFiltered].filter(
      (p) => p.sku && p.sku !== ADMIN_OPTIONS_SKU && !hidden.has(p.sku)
    );
    return combined.map((p) => this.applyOverride(p, map[p.sku]));
  });

  readonly customItemCount = computed(() => this.customProducts().length);
  readonly maxCustomItems = MAX_CUSTOM_ITEMS;

  private lastMetaSignature = '';
  private lastCustomTriggerSignature = '';
  private hasLoadedCustomPayloads = false;
  private pendingWrites = 0;
  private lastActivityAt = Date.now();
  private knownCustomTimestamps: Record<string, string> = {};
  private knownOptionsUpdatedAt = '';
  private readonly fullDetailCache = new Map<string, ProductDetail>();

  constructor() {
    const initialOpts = this.adminOptions();
    if (initialOpts.siteBackground) {
      this.theme.applySiteBackgroundConfig(initialOpts.siteBackground);
    }
    this.hydrateFromIdb();
    this.syncFromServer(false);
    this.setupLiveSyncListeners();
  }

  private hydrateFromIdb(): void {
    void idbGet<IdbSummariesCache>(IDB_SUMMARIES_KEY).then((cached) => {
      if (cached && Array.isArray(cached.items) && cached.items.length > 0 && !this.hasLoadedCustomPayloads && this.customProducts().length === 0) {
        this.customProducts.set(cached.items);
        this.knownCustomTimestamps = cached.timestamps || {};
        this.knownOptionsUpdatedAt = cached.optionsUpdatedAt || '';
      }
    });
  }

  private persistSummariesIdb(list: ProductDetail[]): void {
    const payload: IdbSummariesCache = {
      items: list,
      timestamps: { ...this.knownCustomTimestamps },
      optionsUpdatedAt: this.knownOptionsUpdatedAt
    };
    void idbSet(IDB_SUMMARIES_KEY, payload);
  }

  private cacheFullDetail(sku: string, detail: ProductDetail): void {
    if (this.fullDetailCache.has(sku)) {
      this.fullDetailCache.delete(sku);
    } else if (this.fullDetailCache.size >= MAX_FULL_DETAIL_CACHE) {
      const oldestKey = this.fullDetailCache.keys().next().value;
      if (oldestKey) this.fullDetailCache.delete(oldestKey);
    }
    this.fullDetailCache.set(sku, detail);
  }

  syncFromServer(forceFullCustom = false): void {
    // Never let a background poll overwrite local state while an admin write is in flight
    if (this.pendingWrites > 0 && !forceFullCustom) {
      return;
    }

    // Remove eager double-fetch before metadata arrives so unchanged visits spend only ~1.5 KB
    const firedParallelCustom = false;

    // Run lightweight ~1.5 KB metadata poll first; fetch ONLY changed SKUs (0 KB on unchanged visits!)
    const metaUrl = `${this.tableUrl}?select=sku,stock,price_mxn,size_label,hidden,updated_at&order=updated_at.desc`;
    const headers = this.readHeaders();

    this.http
      .get<SupabaseMetaRow[]>(metaUrl, { headers })
      .pipe(timeout(15000), retry({ count: 1, delay: 1200 }))
      .subscribe({
        next: (rows) => {
          if (!Array.isArray(rows)) return;
          if (this.pendingWrites > 0 && !forceFullCustom) {
            return;
          }

          const serverOverrides: Record<string, ProductOverride> = {};
          const serverHidden: string[] = [];
          const customTriggerParts: string[] = [];
          const serverCustomTimestamps: Record<string, string> = {};
          const activeCustomOrder: string[] = [];
          let serverOptionsUpdatedAt = '';

          for (const row of rows) {
            const sku = (row?.sku || '').trim();
            if (!sku) continue;

            if (sku === ADMIN_OPTIONS_SKU) {
              serverOptionsUpdatedAt = row.updated_at || '';
              customTriggerParts.push(`${sku}:${serverOptionsUpdatedAt}`);
              continue;
            }
            if (row.hidden) {
              serverHidden.push(sku);
            }
            if (row.stock !== null || row.price_mxn !== null || (row.size_label && row.size_label.trim())) {
              serverOverrides[sku] = {
                ...(row.stock !== null && row.stock !== undefined ? { stock: row.stock } : {}),
                ...(row.price_mxn !== null && row.price_mxn !== undefined ? { priceMxn: row.price_mxn } : {}),
                ...(row.size_label && row.size_label.trim() ? { sizeLabel: row.size_label.trim() } : {})
              };
            }
            if (!FALLBACK_SKU_SET.has(sku) && !row.hidden) {
              const ts = row.updated_at || '';
              serverCustomTimestamps[sku] = ts;
              activeCustomOrder.push(sku);
              customTriggerParts.push(`${sku}:${ts}`);
            }
          }

          const metaSignature = JSON.stringify({ o: serverOverrides, h: serverHidden });
          const customTriggerSignature = customTriggerParts.join('|');

          this.isSyncedWithServer.set(true);
          if (this.pendingWrites === 0) {
            this.syncStatus.set(this.auth.isAdmin() && !this.auth.isServerAuthenticated() ? 'local-only' : 'synced');
            this.syncMessage.set(
              this.auth.isAdmin() && !this.auth.isServerAuthenticated()
                ? 'Sesión expirada: pulsa RECONECTAR SESIÓN para publicar cambios al público.'
                : 'Supabase en vivo: los cambios se ven al instante en todos los dispositivos.'
            );
          }

          if (metaSignature !== this.lastMetaSignature) {
            this.lastMetaSignature = metaSignature;
            this.overrides.set(serverOverrides);
            this.saveOverrides(serverOverrides);

            this.hiddenSkus.set(serverHidden);
            this.saveHiddenSkus(serverHidden);
          }

          // Prune deleted/hidden custom items locally immediately (0 extra HTTP calls)
          const hiddenSet = new Set(serverHidden);
          const currentCustom = this.customProducts();
          const prunedCustom = currentCustom.filter(
            (p) => !hiddenSet.has(p.sku) && (!activeCustomOrder.length || p.sku in serverCustomTimestamps)
          );
          if (prunedCustom.length !== currentCustom.length) {
            this.customProducts.set(prunedCustom);
          }

          const optsChanged =
            forceFullCustom ||
            !this.knownOptionsUpdatedAt ||
            serverOptionsUpdatedAt !== this.knownOptionsUpdatedAt;
          if (optsChanged) {
            this.fetchAdminOptions(serverOptionsUpdatedAt);
          }

          const changedSkus = activeCustomOrder.filter(
            (sku) => forceFullCustom || this.knownCustomTimestamps[sku] !== serverCustomTimestamps[sku]
          );

          this.lastCustomTriggerSignature = customTriggerSignature;

          if (changedSkus.length > 0) {
            this.fetchCustomDelta(changedSkus, activeCustomOrder, serverCustomTimestamps);
          } else {
            this.hasLoadedCustomPayloads = true;
            // Remove stale timestamp keys for deleted items
            this.knownCustomTimestamps = serverCustomTimestamps;
            this.persistSummariesIdb(prunedCustom);
          }
        },
        error: () => {
          if (this.pendingWrites === 0) {
            this.syncStatus.set('error');
            this.syncMessage.set('No se pudo leer Supabase. Verifica tu conexión a internet.');
          }
        }
      });
  }

  private fetchAdminOptions(nextUpdatedAt: string): void {
    const optsUrl = `${this.tableUrl}?sku=eq.${ADMIN_OPTIONS_SKU}&select=custom_product_json&limit=1`;
    this.http
      .get<{ custom_product_json: unknown }[]>(optsUrl, { headers: this.readHeaders() })
      .pipe(timeout(12000), retry({ count: 1, delay: 800 }))
      .subscribe({
        next: (rows) => {
          const raw = rows?.[0]?.custom_product_json;
          if (raw && typeof raw === 'object') {
            const serverOptions = this.normalizeOptions(raw as Partial<AdminCatalogOptions>);
            this.adminOptions.set(serverOptions);
            this.saveAdminOptionsLocal(serverOptions);
            this.knownOptionsUpdatedAt = nextUpdatedAt || new Date().toISOString();
            this.persistSummariesIdb(this.customProducts());
            if (serverOptions.siteBackground) {
              this.theme.applySiteBackgroundConfig(serverOptions.siteBackground);
            }
          }
        },
        error: () => {
          // Keep cached options
        }
      });
  }

  private fetchCustomDelta(
    changedSkus: string[],
    activeOrder: string[],
    serverTimestamps: Record<string, string>
  ): void {
    const headers = this.readHeaders();
    const applyRows = (rows: SupabaseSummaryRow[]) => {
      if (!Array.isArray(rows) || this.pendingWrites > 0) return;
      const bySku = new Map<string, ProductDetail>();
      for (const existing of this.customProducts()) {
        bySku.set(existing.sku, existing);
      }
      const missingThumbSkus: string[] = [];
      for (const r of rows) {
        const mapped = this.mapSummaryRow(r);
        if (!mapped) continue;
        bySku.set(mapped.sku, mapped);
        this.knownCustomTimestamps[mapped.sku] = serverTimestamps[mapped.sku] || r.updated_at || '';
        if (!mapped.gridThumbUrl) {
          missingThumbSkus.push(mapped.sku);
        }
      }
      const ordered: ProductDetail[] = [];
      for (const sku of activeOrder) {
        const item = bySku.get(sku);
        if (item) ordered.push(item);
      }
      this.hasLoadedCustomPayloads = true;
      this.customProducts.set(ordered);
      this.persistSummariesIdb(ordered);

      if (missingThumbSkus.length > 0) {
        this.fetchMissingFrontImages(missingThumbSkus);
      }
    };

    const fetchChunk = (skus: string[]) => {
      const encoded = skus.map((s) => encodeURIComponent(s)).join(',');
      const url = `${this.tableUrl}?select=${PROJECTION_FIELDS}&sku=in.(${encoded})&hidden=eq.false`;
      return this.http.get<SupabaseSummaryRow[]>(url, { headers }).pipe(timeout(20000), retry({ count: 1, delay: 900 }));
    };

    // First priority batch: up to 12 newest changed SKUs (~175 KB max!)
    const batch1 = changedSkus.slice(0, 12);
    const rest = changedSkus.slice(12);

    fetchChunk(batch1).subscribe({
      next: (rows1) => {
        applyRows(rows1);
        if (rest.length > 0) {
          // Load remaining items quietly in chunks of 20
          for (let i = 0; i < rest.length; i += 20) {
            fetchChunk(rest.slice(i, i + 20)).subscribe({
              next: (rowsN) => applyRows(rowsN),
              error: () => {}
            });
          }
        }
      },
      error: () => {
        // Keep IndexedDB cached items on transient failure
      }
    });
  }

  private fetchMissingFrontImages(skus: string[]): void {
    const encoded = skus.map((s) => encodeURIComponent(s)).join(',');
    const url = `${this.tableUrl}?select=sku,frontImg:custom_product_json->images->0->>imageUrl&sku=in.(${encoded})`;
    this.http
      .get<{ sku: string; frontImg?: string | null }[]>(url, { headers: this.readHeaders() })
      .pipe(timeout(15000))
      .subscribe({
        next: (rows) => {
          if (!Array.isArray(rows) || !rows.length) return;
          const imgMap = new Map<string, string>();
          for (const r of rows) {
            if (r?.sku && r.frontImg) imgMap.set(r.sku, r.frontImg);
          }
          if (imgMap.size === 0) return;
          const updated = this.customProducts().map((p) => {
            const img = imgMap.get(p.sku);
            if (!img) return p;
            return {
              ...p,
              images: [{ imageUrl: img, altText: `Frente ${p.title}`, sortOrder: 0, primaryImage: true }]
            };
          });
          this.customProducts.set(updated);
          this.persistSummariesIdb(updated);
        },
        error: () => {}
      });
  }

  private mapSummaryRow(row: SupabaseSummaryRow): ProductDetail | null {
    const sku = (row?.sku || '').trim();
    if (!sku) return null;
    const frontUrl = row.gridThumbUrl || row.frontImg || '';
    const title = (row.title || sku).trim();
    const catName = (row.catName || 'Catálogo').trim();
    const catSlug = (row.catSlug || 'catalogo').trim();
    const brandName = (row.brandName || 'Thedocoo').trim();
    const brandSlug = (row.brandSlug || 'thedocoo').trim();
    return {
      id: Number(row.id) || Date.now(),
      sku,
      title,
      slug: (row.slug || sku.toLowerCase()).trim(),
      description: '',
      priceMxn: Number(row.priceMxn) || 0,
      compareAtPriceMxn: null,
      sizeLabel: (row.sizeLabel || 'M').trim(),
      measurements: null,
      styleEra: ((row.styleEra || 'ARCHIVE') as StyleEra),
      conditionGrade: ((row.conditionGrade || 'MINT_9_10') as GarmentCondition),
      stock: Number(row.stock ?? 1),
      dropTag: 'NEW DROP',
      featured: true,
      category: {
        id: 0,
        name: catName,
        slug: catSlug,
        description: null,
        imageUrl: null,
        displayOrder: 99
      },
      brand: {
        id: 0,
        name: brandName,
        slug: brandSlug,
        originCountry: 'MX',
        featured: true
      },
      images: frontUrl
        ? [{ imageUrl: frontUrl, altText: `Frente ${title}`, sortOrder: 0, primaryImage: true }]
        : [],
      itemKind: row.itemKind === 'accessory' ? 'accessory' : 'garment',
      accessoryGroup: row.accessoryGroup || null,
      gridThumbUrl: row.gridThumbUrl || null
    };
  }

  /**
   * Loads the full multi-image ProductDetail (front, back, details, description, measurements)
   * on-demand when a customer opens QuickView for a custom garment.
   */
  loadFullProductDetail(sku: string): Observable<ProductDetail | null> {
    const cleanSku = (sku || '').trim();
    if (!cleanSku) return of(null);

    const ov = this.overrides()[cleanSku];
    const cached = this.fullDetailCache.get(cleanSku);
    if (cached) {
      return of(this.applyOverride(cached, ov));
    }

    const fallback = FALLBACK_PRODUCTS.find((p) => p.sku === cleanSku);
    if (fallback) {
      return of(this.applyOverride(fallback, ov));
    }

    const url = `${this.tableUrl}?sku=eq.${encodeURIComponent(cleanSku)}&select=custom_product_json&limit=1`;
    return this.http.get<{ custom_product_json: ProductDetail | null }[]>(url, { headers: this.readHeaders() }).pipe(
      timeout(15000),
      map((rows) => {
        const prod = rows?.[0]?.custom_product_json;
        if (!prod || !prod.sku) return null;
        this.cacheFullDetail(cleanSku, prod);
        return this.applyOverride(prod, this.overrides()[cleanSku]);
      }),
      catchError(() => of(null))
    );
  }

  saveAdminOptions(
    next: AdminCatalogOptions,
    onResult?: (synced: boolean, msg: string) => void,
    forcePreviewBg = false
  ): void {
    const prev = this.adminOptions();
    const clean = this.normalizeOptions(next);
    this.adminOptions.set(clean);
    this.saveAdminOptionsLocal(clean);
    if (clean.siteBackground) {
      this.theme.applySiteBackgroundConfig(clean.siteBackground, forcePreviewBg);
    }

    const payload = {
      sku: ADMIN_OPTIONS_SKU,
      hidden: true,
      custom_product_json: clean,
      updated_at: new Date().toISOString()
    };

    this.upsertRow(
      payload,
      'Opciones personalizadas guardadas en Supabase.',
      'No se pudieron guardar las opciones en Supabase',
      onResult,
      () => {
        this.adminOptions.set(prev);
        this.saveAdminOptionsLocal(prev);
      }
    );
  }

  addProduct(product: ProductDetail, onResult?: (synced: boolean, msg: string) => void): void {
    const prevCustom = this.customProducts();
    const prevHidden = this.hiddenSkus();

    const nextCustom = [product, ...prevCustom.filter((p) => p.sku !== product.sku)];
    const nextHidden = prevHidden.filter((s) => s !== product.sku);
    const updatedAt = new Date().toISOString();
    this.cacheFullDetail(product.sku, product);
    this.knownCustomTimestamps[product.sku] = updatedAt;
    this.customProducts.set(nextCustom);
    this.persistSummariesIdb(nextCustom);
    if (nextHidden.length !== prevHidden.length) {
      this.hiddenSkus.set(nextHidden);
      this.saveHiddenSkus(nextHidden);
    }

    const payload = {
      sku: product.sku,
      stock: product.stock,
      price_mxn: product.priceMxn,
      size_label: product.sizeLabel,
      hidden: false,
      custom_product_json: product,
      updated_at: updatedAt
    };

    this.upsertRow(
      payload,
      `Prenda ${product.sku} publicada en Supabase y visible para todo el público.`,
      `No se pudo guardar ${product.sku} en Supabase`,
      (synced, msg) => {
        if (synced) {
          this.hasLoadedCustomPayloads = true;
          this.lastCustomTriggerSignature = '';
        }
        onResult?.(synced, msg);
      },
      () => {
        // Roll back immediately on failure so no ghost garment appears and disappears later
        this.fullDetailCache.delete(product.sku);
        this.customProducts.set(prevCustom);
        this.persistSummariesIdb(prevCustom);
        this.hiddenSkus.set(prevHidden);
        this.saveHiddenSkus(prevHidden);
      }
    );
  }

  removeProductBySkuOrId(id: number, sku: string, onResult?: (synced: boolean, msg: string) => void): void {
    const prevCustom = this.customProducts();
    const prevHidden = this.hiddenSkus();
    const isCustom = prevCustom.some((p) => p.id === id && p.sku === sku);

    if (isCustom) {
      const next = prevCustom.filter((p) => p.id !== id);
      this.fullDetailCache.delete(sku);
      this.customProducts.set(next);
      this.persistSummariesIdb(next);
    } else {
      const nextHidden = Array.from(new Set([...prevHidden, sku]));
      this.hiddenSkus.set(nextHidden);
      this.saveHiddenSkus(nextHidden);
    }

    const payload = {
      sku,
      hidden: true,
      custom_product_json: null,
      updated_at: new Date().toISOString()
    };

    this.upsertRow(
      payload,
      `Prenda ${sku} eliminada para todo el público en Supabase.`,
      `No se pudo eliminar ${sku} en Supabase`,
      onResult,
      () => {
        this.customProducts.set(prevCustom);
        this.saveToStorage(prevCustom);
        this.hiddenSkus.set(prevHidden);
        this.saveHiddenSkus(prevHidden);
      }
    );
  }

  restoreAllHidden(onResult?: (synced: boolean, msg: string) => void): void {
    const prevHidden = this.hiddenSkus();
    this.hiddenSkus.set([]);
    this.saveHiddenSkus([]);

    if (!this.auth.isServerAuthenticated()) {
      this.hiddenSkus.set(prevHidden);
      this.saveHiddenSkus(prevHidden);
      this.syncStatus.set('local-only');
      const msg = 'Sesión expirada. Pulsa RECONECTAR SESIÓN para sincronizar en Supabase.';
      this.syncMessage.set(msg);
      onResult?.(false, msg);
      return;
    }

    this.pendingWrites++;
    this.syncStatus.set('syncing');
    this.executeWithAutoRefresh((headers) =>
      this.http.patch(
        `${this.tableUrl}?hidden=eq.true&sku=neq.${ADMIN_OPTIONS_SKU}`,
        { hidden: false, updated_at: new Date().toISOString() },
        { headers }
      )
    ).subscribe({
      next: () => {
        this.pendingWrites = Math.max(0, this.pendingWrites - 1);
        this.syncStatus.set('synced');
        const msg = 'Prendas restauradas para todo el público en Supabase.';
        this.syncMessage.set(msg);
        onResult?.(true, msg);
      },
      error: (err) => {
        this.pendingWrites = Math.max(0, this.pendingWrites - 1);
        this.hiddenSkus.set(prevHidden);
        this.saveHiddenSkus(prevHidden);
        this.syncStatus.set('error');
        const msg = this.describeWriteError('Error restaurando prendas en Supabase', err);
        this.syncMessage.set(msg);
        onResult?.(false, msg);
      }
    });
  }

  setOverride(sku: string, patch: ProductOverride, onResult?: (synced: boolean, msg: string) => void): void {
    const prevOverrides = this.overrides();
    const current = { ...prevOverrides };
    const existing = current[sku] || {};
    const cleanSize = patch.sizeLabel !== undefined ? patch.sizeLabel.trim().toUpperCase() : existing.sizeLabel;
    const nextOverride: ProductOverride = {
      stock: patch.stock !== undefined ? Math.max(0, Math.floor(patch.stock)) : existing.stock,
      priceMxn: patch.priceMxn !== undefined ? Math.max(0, Math.round(patch.priceMxn)) : existing.priceMxn,
      ...(cleanSize ? { sizeLabel: cleanSize } : {})
    };
    current[sku] = nextOverride;
    this.overrides.set(current);
    this.saveOverrides(current);

    const payload: Record<string, unknown> = {
      sku,
      updated_at: new Date().toISOString()
    };
    if (nextOverride.stock !== undefined) payload['stock'] = nextOverride.stock;
    if (nextOverride.priceMxn !== undefined) payload['price_mxn'] = nextOverride.priceMxn;
    if (nextOverride.sizeLabel) payload['size_label'] = nextOverride.sizeLabel;

    const readableSizes = nextOverride.sizeLabel
      ? nextOverride.sizeLabel.replace(/^SIZES:/, '').split(',').filter(Boolean).join('/') || 'AGOTADO'
      : '';
    const sizePart = readableSizes ? ` · Tallas ${readableSizes}` : '';
    const successMsg = `Guardado en vivo ${sku}: Stock ${nextOverride.stock ?? '-'} · $${nextOverride.priceMxn ?? '-'} MXN${sizePart}`;

    this.upsertRow(
      payload,
      successMsg,
      `No se pudo sincronizar ${sku} en Supabase`,
      onResult,
      () => {
        this.overrides.set(prevOverrides);
        this.saveOverrides(prevOverrides);
      }
    );
  }

  findBySlug(slug: string): ProductDetail | undefined {
    return this.allEffectiveProducts().find((p) => p.slug === slug);
  }

  private upsertRow(
    payload: Record<string, unknown>,
    successMsg: string,
    errorPrefix: string,
    onResult?: (synced: boolean, msg: string) => void,
    onRollback?: () => void
  ): void {
    if (!this.auth.isServerAuthenticated()) {
      onRollback?.();
      this.syncStatus.set('local-only');
      const msg = 'Sesión expirada: pulsa RECONECTAR SESIÓN para guardar en Supabase.';
      this.syncMessage.set(msg);
      onResult?.(false, msg);
      return;
    }

    this.pendingWrites++;
    this.syncStatus.set('syncing');
    this.executeWithAutoRefresh((headers) =>
      this.http.post(`${this.tableUrl}?on_conflict=sku`, payload, {
        headers: headers.set('Prefer', 'resolution=merge-duplicates,return=minimal')
      })
    ).subscribe({
      next: () => {
        this.pendingWrites = Math.max(0, this.pendingWrites - 1);
        this.isSyncedWithServer.set(true);
        this.syncStatus.set('synced');
        this.syncMessage.set(successMsg);
        onResult?.(true, successMsg);
      },
      error: (err) => {
        this.pendingWrites = Math.max(0, this.pendingWrites - 1);
        onRollback?.();
        const detailedMsg = this.describeWriteError(errorPrefix, err);
        this.syncStatus.set('error');
        this.syncMessage.set(detailedMsg);
        onResult?.(false, detailedMsg);
      }
    });
  }

  private executeWithAutoRefresh<T>(requestFactory: (headers: HttpHeaders) => Observable<T>): Observable<T> {
    return this.auth.ensureFreshToken().pipe(
      switchMap((token) =>
        requestFactory(this.writeHeaders(token)).pipe(
          timeout(45000),
          catchError((err: unknown) => {
            if (err instanceof HttpErrorResponse && (err.status === 401 || err.status === 403)) {
              return this.auth.refreshSession().pipe(
                switchMap((newToken) => requestFactory(this.writeHeaders(newToken)).pipe(timeout(45000)))
              );
            }
            if (err instanceof HttpErrorResponse && (err.status === 0 || err.status >= 500)) {
              return requestFactory(this.writeHeaders(token)).pipe(timeout(45000));
            }
            return throwError(() => err);
          })
        )
      )
    );
  }

  private describeWriteError(prefix: string, err: unknown): string {
    if (this.auth.needsReconnect()) {
      return `${prefix}: sesión expirada. Pulsa RECONECTAR SESIÓN e intenta de nuevo.`;
    }
    if (err instanceof HttpErrorResponse) {
      if (err.status === 401 || err.status === 403 || (err.status === 400 && err.url?.includes('/auth/v1/token'))) {
        this.auth.needsReconnect.set(true);
        return `${prefix}: sesión expirada. Pulsa RECONECTAR SESIÓN e intenta de nuevo.`;
      }
      if (err.status === 413) {
        return `${prefix}: las fotos superan el límite de tamaño. Sube menos fotos o fotos más ligeras.`;
      }
      if (err.status === 0) {
        return `${prefix}: sin conexión estable a internet. Intenta de nuevo.`;
      }
      const detail =
        typeof err.error === 'object' && err.error && 'message' in err.error
          ? String((err.error as { message?: string }).message || '')
          : '';
      return detail
        ? `${prefix} (error ${err.status}: ${detail}).`
        : `${prefix} (error ${err.status}). Intenta de nuevo.`;
    }
    if (err && typeof err === 'object' && (err as { name?: string }).name === 'TimeoutError') {
      return `${prefix}: la conexión tardó demasiado. Intenta de nuevo.`;
    }
    return `${prefix}. Pulsa RECONECTAR SESIÓN e intenta de nuevo.`;
  }

  private readHeaders(): HttpHeaders {
    return new HttpHeaders({
      apikey: environment.supabaseKey,
      Authorization: `Bearer ${environment.supabaseKey}`
    });
  }

  private writeHeaders(token: string | null): HttpHeaders {
    return new HttpHeaders({
      apikey: environment.supabaseKey,
      Authorization: `Bearer ${token || ''}`,
      'Content-Type': 'application/json'
    });
  }

  private setupLiveSyncListeners(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const markActive = () => {
      this.lastActivityAt = Date.now();
    };
    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });
    window.addEventListener('scroll', markActive, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        markActive();
        if (this.auth.isAdmin()) {
          this.auth.refreshSessionIfNeeded();
        }
        this.syncFromServer();
      }
    });

    // Adaptive low-egress polling: 20s in /admin, 45s on public storefront, paused after 8 min idle
    let tick = 0;
    window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - this.lastActivityAt > IDLE_PAUSE_MS) return;
      tick++;
      const onAdmin = window.location.pathname.startsWith('/admin');
      if (onAdmin) {
        if (tick % 4 === 0) this.syncFromServer(); // 20s (4 * 5s)
      } else {
        if (tick % 9 === 0) this.syncFromServer(); // 45s (9 * 5s)
      }
    }, 5000);
  }

  private applyOverride(p: ProductDetail, ov?: ProductOverride): ProductDetail {
    if (!ov) return p;
    return {
      ...p,
      stock: ov.stock !== undefined ? ov.stock : p.stock,
      priceMxn: ov.priceMxn !== undefined ? ov.priceMxn : p.priceMxn,
      sizeLabel: ov.sizeLabel && ov.sizeLabel.trim() ? ov.sizeLabel.trim() : p.sizeLabel
    };
  }

  private loadFromStorage(): ProductDetail[] {
    if (typeof localStorage === 'undefined') return [];
    // Purge legacy multi-MB base64 image cache from localStorage so it NEVER exhausts
    // the 5 MB Safari/Chrome quota and breaks auth refresh token persistence!
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    return [];
  }

  private saveToStorage(_list: ProductDetail[]): void {
    // Intentionally kept in memory + live Supabase only; never bloat 5 MB localStorage quota with base64 images.
  }

  private loadOverrides(): Record<string, ProductOverride> {
    if (typeof localStorage === 'undefined') return {};
    try {
      const raw = localStorage.getItem(OVERRIDES_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, ProductOverride>) : {};
    } catch {
      return {};
    }
  }

  private saveOverrides(map: Record<string, ProductOverride>): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(OVERRIDES_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadHiddenSkus(): string[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(HIDDEN_SKUS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }

  private saveHiddenSkus(list: string[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(HIDDEN_SKUS_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors
    }
  }

  private normalizeOptions(raw?: Partial<AdminCatalogOptions> | null): AdminCatalogOptions {
    const cleanList = (arr: unknown, fallback: string[]): string[] => {
      if (!Array.isArray(arr)) return [...fallback];
      const unique: string[] = [];
      for (const item of arr) {
        if (typeof item !== 'string') continue;
        const val = item.replace(/[<>]/g, '').trim();
        if (val && !unique.some((u) => u.toLowerCase() === val.toLowerCase())) {
          unique.push(val);
        }
      }
      return unique.length > 0 ? unique : [...fallback];
    };
    const bgRaw = raw?.siteBackground;
    const siteBackground: SiteBackgroundConfig = bgRaw
      ? {
          defaultMode: bgRaw.defaultMode || DEFAULT_SITE_BACKGROUND.defaultMode,
          customUrl: typeof bgRaw.customUrl === 'string' ? bgRaw.customUrl.trim() : '',
          customContrast: bgRaw.customContrast === 'light' ? 'light' : 'dark',
          overlayOpacity: Number.isFinite(Number(bgRaw.overlayOpacity))
            ? Math.max(0, Math.min(0.8, Number(bgRaw.overlayOpacity)))
            : DEFAULT_SITE_BACKGROUND.overlayOpacity
        }
      : { ...DEFAULT_SITE_BACKGROUND };
    return {
      categories: cleanList(raw?.categories, DEFAULT_ADMIN_OPTIONS.categories),
      brands: cleanList(raw?.brands, DEFAULT_ADMIN_OPTIONS.brands),
      eras: cleanList(raw?.eras, DEFAULT_ADMIN_OPTIONS.eras),
      conditions: cleanList(raw?.conditions, DEFAULT_ADMIN_OPTIONS.conditions),
      accessoryGroups: cleanList(raw?.accessoryGroups, DEFAULT_ADMIN_OPTIONS.accessoryGroups),
      siteBackground
    };
  }

  private loadAdminOptions(): AdminCatalogOptions {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_ADMIN_OPTIONS };
    try {
      const raw = localStorage.getItem(ADMIN_OPTIONS_KEY);
      if (!raw) return { ...DEFAULT_ADMIN_OPTIONS };
      return this.normalizeOptions(JSON.parse(raw) as Partial<AdminCatalogOptions>);
    } catch {
      return { ...DEFAULT_ADMIN_OPTIONS };
    }
  }

  private saveAdminOptionsLocal(opts: AdminCatalogOptions): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(ADMIN_OPTIONS_KEY, JSON.stringify(opts));
    } catch {
      // Ignore storage quota errors
    }
  }
}
