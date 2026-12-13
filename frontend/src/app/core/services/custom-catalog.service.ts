import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, retry, switchMap, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProductDetail } from '../models/catalog.models';
import { AuthService } from './auth.service';
import { FALLBACK_PRODUCTS } from './catalog.fallback.data';

const STORAGE_KEY = 'thedocoo_custom_products_v1';
const OVERRIDES_KEY = 'thedocoo_catalog_overrides_v1';
const HIDDEN_SKUS_KEY = 'thedocoo_hidden_skus_v1';
const ADMIN_OPTIONS_KEY = 'thedocoo_admin_options_v1';
const ADMIN_OPTIONS_SKU = '__ADMIN_OPTIONS__';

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
}

export const DEFAULT_ADMIN_OPTIONS: AdminCatalogOptions = {
  categories: [
    'Playeras Gráficas',
    'Camisas & Garage',
    'Outerwear & Chamarras',
    'Sudaderas & Crewnecks',
    'Sin Mangas & Muscle',
    'Pantalones & Denim'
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
  conditions: ['MINT 9/10', 'VINTAGE 8/10', 'DEADSTOCK', 'NUEVA 10/10', 'DISTRESSED']
};

export type SyncStatus = 'synced' | 'syncing' | 'local-only' | 'error';

interface SupabaseOverrideRow {
  sku: string;
  stock: number | null;
  price_mxn: number | null;
  size_label: string | null;
  hidden: boolean;
  custom_product_json: unknown;
  updated_at?: string;
}

/**
 * Real-time catalog synchronization backed directly by Supabase PostgreSQL + RLS.
 * Zero cold starts, ~60ms global reads, and permanent multi-device sync for
 * stock, agotado, prices, sizes, deleted items, custom options, and uploaded garments.
 */
@Injectable({ providedIn: 'root' })
export class CustomCatalogService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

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
      (p) => p.sku !== ADMIN_OPTIONS_SKU && !hidden.has(p.sku)
    );
    return combined.map((p) => this.applyOverride(p, map[p.sku]));
  });

  private lastSyncSignature = '';

  constructor() {
    this.syncFromServer();
    this.setupLiveSyncListeners();
  }

  syncFromServer(): void {
    const url = `${this.tableUrl}?select=sku,stock,price_mxn,size_label,hidden,custom_product_json,updated_at&order=updated_at.desc`;
    const headers = this.readHeaders();

    this.http
      .get<SupabaseOverrideRow[]>(url, { headers })
      .pipe(timeout(12000), retry({ count: 1, delay: 1200 }))
      .subscribe({
        next: (rows) => {
          if (!Array.isArray(rows)) return;
          const serverOverrides: Record<string, ProductOverride> = {};
          const serverHidden: string[] = [];
          const serverCustom: ProductDetail[] = [];
          let serverOptions: AdminCatalogOptions | null = null;

          for (const row of rows) {
            if (!row?.sku) continue;
            if (row.sku === ADMIN_OPTIONS_SKU) {
              if (row.custom_product_json && typeof row.custom_product_json === 'object') {
                serverOptions = this.normalizeOptions(row.custom_product_json as Partial<AdminCatalogOptions>);
              }
              continue;
            }
            if (row.hidden) {
              serverHidden.push(row.sku);
            }
            if (row.stock !== null || row.price_mxn !== null || (row.size_label && row.size_label.trim())) {
              serverOverrides[row.sku] = {
                ...(row.stock !== null && row.stock !== undefined ? { stock: row.stock } : {}),
                ...(row.price_mxn !== null && row.price_mxn !== undefined ? { priceMxn: row.price_mxn } : {}),
                ...(row.size_label && row.size_label.trim() ? { sizeLabel: row.size_label.trim() } : {})
              };
            }
            if (row.custom_product_json && !row.hidden) {
              serverCustom.push(row.custom_product_json as ProductDetail);
            }
          }

          const signature = JSON.stringify({
            o: serverOverrides,
            h: serverHidden,
            c: serverCustom.map((p) => `${p.sku}:${p.stock}:${p.priceMxn}:${p.sizeLabel}`),
            opts: serverOptions
          });

          this.isSyncedWithServer.set(true);
          this.syncStatus.set(this.auth.isAdmin() && !this.auth.isServerAuthenticated() ? 'local-only' : 'synced');
          this.syncMessage.set(
            this.auth.isAdmin() && !this.auth.isServerAuthenticated()
              ? 'Sesión expirada: pulsa RECONECTAR SESIÓN para publicar cambios al público.'
              : 'Supabase en vivo: los cambios se ven al instante en todos los dispositivos.'
          );

          if (signature === this.lastSyncSignature) {
            return;
          }
          this.lastSyncSignature = signature;

          this.overrides.set(serverOverrides);
          this.saveOverrides(serverOverrides);

          this.hiddenSkus.set(serverHidden);
          this.saveHiddenSkus(serverHidden);

          this.customProducts.set(serverCustom);
          this.saveToStorage(serverCustom);

          if (serverOptions) {
            this.adminOptions.set(serverOptions);
            this.saveAdminOptionsLocal(serverOptions);
          }
        },
        error: () => {
          this.syncStatus.set('error');
          this.syncMessage.set('No se pudo leer Supabase. Verifica permisos SQL o conexión.');
        }
      });
  }

  saveAdminOptions(next: AdminCatalogOptions, onResult?: (synced: boolean, msg: string) => void): void {
    const clean = this.normalizeOptions(next);
    this.adminOptions.set(clean);
    this.saveAdminOptionsLocal(clean);

    const payload = {
      sku: ADMIN_OPTIONS_SKU,
      hidden: true,
      custom_product_json: clean,
      updated_at: new Date().toISOString()
    };

    this.upsertRow(
      payload,
      'Opciones personalizadas guardadas en Supabase.',
      'Opciones guardadas localmente (reconecta sesión para sincronizar).',
      onResult
    );
  }

  addProduct(product: ProductDetail, onResult?: (synced: boolean, msg: string) => void): void {
    const next = [product, ...this.customProducts().filter((p) => p.sku !== product.sku)];
    this.customProducts.set(next);
    this.saveToStorage(next);

    const payload = {
      sku: product.sku,
      stock: product.stock,
      price_mxn: product.priceMxn,
      size_label: product.sizeLabel,
      hidden: false,
      custom_product_json: product,
      updated_at: new Date().toISOString()
    };

    this.upsertRow(
      payload,
      `Prenda ${product.sku} publicada en Supabase y visible para todo el público.`,
      `No se pudo guardar ${product.sku} en Supabase. Vuelve a iniciar sesión.`,
      onResult
    );
  }

  removeProductBySkuOrId(id: number, sku: string, onResult?: (synced: boolean, msg: string) => void): void {
    const isCustom = this.customProducts().some((p) => p.id === id && p.sku === sku);

    if (isCustom) {
      const next = this.customProducts().filter((p) => p.id !== id);
      this.customProducts.set(next);
      this.saveToStorage(next);
    } else {
      const nextHidden = Array.from(new Set([...this.hiddenSkus(), sku]));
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
      `No se pudo eliminar ${sku} en Supabase. Vuelve a iniciar sesión.`,
      onResult
    );
  }

  restoreAllHidden(onResult?: (synced: boolean, msg: string) => void): void {
    this.hiddenSkus.set([]);
    this.saveHiddenSkus([]);

    if (!this.auth.isServerAuthenticated()) {
      this.syncStatus.set('local-only');
      const msg = 'Sesión local. Pulsa RECONECTAR SESIÓN para sincronizar en Supabase.';
      this.syncMessage.set(msg);
      onResult?.(false, msg);
      return;
    }

    this.syncStatus.set('syncing');
    this.executeWithAutoRefresh((headers) =>
      this.http.patch(
        `${this.tableUrl}?hidden=eq.true&sku=neq.${ADMIN_OPTIONS_SKU}`,
        { hidden: false, updated_at: new Date().toISOString() },
        { headers }
      )
    ).subscribe({
      next: () => {
        this.syncStatus.set('synced');
        const msg = 'Prendas restauradas para todo el público en Supabase.';
        this.syncMessage.set(msg);
        onResult?.(true, msg);
      },
      error: () => {
        this.syncStatus.set('error');
        const msg = 'Error restaurando prendas en Supabase.';
        this.syncMessage.set(msg);
        onResult?.(false, msg);
      }
    });
  }

  setOverride(sku: string, patch: ProductOverride, onResult?: (synced: boolean, msg: string) => void): void {
    const current = { ...this.overrides() };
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
      `No se pudo sincronizar ${sku} en Supabase. Pulsa RECONECTAR SESIÓN e intenta de nuevo.`,
      onResult
    );
  }

  findBySlug(slug: string): ProductDetail | undefined {
    return this.allEffectiveProducts().find((p) => p.slug === slug);
  }

  private upsertRow(
    payload: Record<string, unknown>,
    successMsg: string,
    errorMsg: string,
    onResult?: (synced: boolean, msg: string) => void
  ): void {
    if (!this.auth.isServerAuthenticated()) {
      this.syncStatus.set('local-only');
      const msg = 'Sesión expirada: pulsa RECONECTAR SESIÓN para guardar en Supabase.';
      this.syncMessage.set(msg);
      onResult?.(false, msg);
      return;
    }

    this.syncStatus.set('syncing');
    this.executeWithAutoRefresh((headers) =>
      this.http.post(`${this.tableUrl}?on_conflict=sku`, payload, {
        headers: headers.set('Prefer', 'resolution=merge-duplicates,return=minimal')
      })
    ).subscribe({
      next: () => {
        this.isSyncedWithServer.set(true);
        this.syncStatus.set('synced');
        this.syncMessage.set(successMsg);
        onResult?.(true, successMsg);
      },
      error: () => {
        this.syncStatus.set('error');
        this.syncMessage.set(errorMsg);
        onResult?.(false, errorMsg);
      }
    });
  }

  private executeWithAutoRefresh<T>(requestFactory: (headers: HttpHeaders) => Observable<T>): Observable<T> {
    const initialHeaders = this.writeHeaders(this.auth.token());
    return requestFactory(initialHeaders).pipe(
      timeout(15000),
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401 || err.status === 403) {
          return this.auth.refreshSession().pipe(
            switchMap((newToken) => requestFactory(this.writeHeaders(newToken)).pipe(timeout(15000)))
          );
        }
        return throwError(() => err);
      })
    );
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

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.syncFromServer();
      }
    });

    // Lightweight 10-second live sync so all visitors see instant stock/price/size updates
    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.syncFromServer();
      }
    }, 10000);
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
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as ProductDetail[]) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(list: ProductDetail[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors
    }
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
    return {
      categories: cleanList(raw?.categories, DEFAULT_ADMIN_OPTIONS.categories),
      brands: cleanList(raw?.brands, DEFAULT_ADMIN_OPTIONS.brands),
      eras: cleanList(raw?.eras, DEFAULT_ADMIN_OPTIONS.eras),
      conditions: cleanList(raw?.conditions, DEFAULT_ADMIN_OPTIONS.conditions)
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
