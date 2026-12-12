import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { retry, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProductDetail } from '../models/catalog.models';
import { AuthService } from './auth.service';
import { FALLBACK_PRODUCTS } from './catalog.fallback.data';

const STORAGE_KEY = 'thedocoo_custom_products_v1';
const OVERRIDES_KEY = 'thedocoo_catalog_overrides_v1';
const HIDDEN_SKUS_KEY = 'thedocoo_hidden_skus_v1';

export interface ProductOverride {
  stock?: number;
  priceMxn?: number;
  sizeLabel?: string;
}

export type SyncStatus = 'synced' | 'syncing' | 'local-only' | 'error';

interface LiveStateResponse {
  overrides?: Record<string, ProductOverride>;
  hiddenSkus?: string[];
  customProducts?: ProductDetail[];
  serverTime?: number;
}

/**
 * Manages owner-uploaded garments, deleted/hidden SKUs, and live stock/price/size
 * overrides for ALL catalog pieces with real-time backend synchronization so
 * every public visitor sees admin changes immediately on any device.
 */
@Injectable({ providedIn: 'root' })
export class CustomCatalogService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly customProducts = signal<ProductDetail[]>(this.loadFromStorage());
  readonly overrides = signal<Record<string, ProductOverride>>(this.loadOverrides());
  readonly hiddenSkus = signal<string[]>(this.loadHiddenSkus());
  readonly isSyncedWithServer = signal<boolean>(false);
  readonly syncStatus = signal<SyncStatus>('syncing');
  readonly syncMessage = signal<string>('Conectando con el servidor...');

  private readonly liveBaseUrl = `${environment.apiBaseUrl}/catalog/live-state`;
  private readonly adminLiveBaseUrl = `${environment.apiBaseUrl}/admin/live-state`;

  readonly allEffectiveProducts = computed<ProductDetail[]>(() => {
    const map = this.overrides();
    const hidden = new Set(this.hiddenSkus());
    const customSkus = new Set(this.customProducts().map((p) => p.sku));
    const fallbackFiltered = FALLBACK_PRODUCTS.filter((p) => !customSkus.has(p.sku));
    const combined = [...this.customProducts(), ...fallbackFiltered].filter(
      (p) => !hidden.has(p.sku)
    );
    return combined.map((p) => this.applyOverride(p, map[p.sku]));
  });

  private lastSyncSignature = '';

  constructor() {
    this.syncFromServer();
    this.setupLiveSyncListeners();
  }

  syncFromServer(): void {
    const url = `${this.liveBaseUrl}?_t=${Date.now()}`;
    this.http
      .get<LiveStateResponse>(url)
      .pipe(timeout(25000), retry({ count: 2, delay: 2500 }))
      .subscribe({
        next: (state) => {
          if (!state || typeof state !== 'object') return;
          const serverOverrides = state.overrides && typeof state.overrides === 'object' ? state.overrides : {};
          const serverHidden = Array.isArray(state.hiddenSkus) ? state.hiddenSkus : [];
          const serverCustom = Array.isArray(state.customProducts) ? state.customProducts : [];

          const signature = JSON.stringify({
            o: serverOverrides,
            h: serverHidden,
            c: serverCustom.map((p) => `${p.sku}:${p.stock}:${p.priceMxn}:${p.sizeLabel}`)
          });
          this.isSyncedWithServer.set(true);
          this.syncStatus.set(this.auth.isAdmin() && !this.auth.isServerAuthenticated() ? 'local-only' : 'synced');
          this.syncMessage.set(
            this.auth.isAdmin() && !this.auth.isServerAuthenticated()
              ? 'Sesión sin token de servidor: cierra sesión y vuelve a entrar para publicar al público.'
              : 'Sincronizado en vivo para todos los dispositivos.'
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
        },
        error: () => {
          this.syncStatus.set('error');
          this.syncMessage.set('El servidor está despertando o sin conexión. Reintentando...');
        }
      });
  }

  addProduct(product: ProductDetail, onResult?: (synced: boolean, msg: string) => void): void {
    const next = [product, ...this.customProducts().filter((p) => p.sku !== product.sku)];
    this.customProducts.set(next);
    this.saveToStorage(next);

    const headers = this.authHeaders();
    if (!headers) {
      this.syncStatus.set('local-only');
      const msg = 'Guardado solo localmente. Cierra sesión y vuelve a entrar para que todos lo vean.';
      this.syncMessage.set(msg);
      onResult?.(false, msg);
      return;
    }

    this.syncStatus.set('syncing');
    this.http
      .post(`${this.adminLiveBaseUrl}/custom-products`, product, { headers })
      .pipe(timeout(25000), retry({ count: 2, delay: 2000 }))
      .subscribe({
        next: () => {
          this.isSyncedWithServer.set(true);
          this.syncStatus.set('synced');
          const msg = `Prenda ${product.sku} publicada y sincronizada para todo el público.`;
          this.syncMessage.set(msg);
          onResult?.(true, msg);
        },
        error: () => {
          this.syncStatus.set('error');
          const msg = `No se pudo sincronizar ${product.sku} con el servidor. Reintenta en unos segundos.`;
          this.syncMessage.set(msg);
          onResult?.(false, msg);
        }
      });
  }

  removeProductBySkuOrId(id: number, sku: string, onResult?: (synced: boolean, msg: string) => void): void {
    const isCustom = this.customProducts().some((p) => p.id === id && p.sku === sku);
    const headers = this.authHeaders();

    if (isCustom) {
      const next = this.customProducts().filter((p) => p.id !== id);
      this.customProducts.set(next);
      this.saveToStorage(next);
    } else {
      const nextHidden = Array.from(new Set([...this.hiddenSkus(), sku]));
      this.hiddenSkus.set(nextHidden);
      this.saveHiddenSkus(nextHidden);
    }

    if (!headers) {
      this.syncStatus.set('local-only');
      const msg = 'Eliminado solo en este dispositivo. Cierra sesión y vuelve a entrar para sincronizar.';
      this.syncMessage.set(msg);
      onResult?.(false, msg);
      return;
    }

    this.syncStatus.set('syncing');
    const req$ = isCustom
      ? this.http.delete(`${this.adminLiveBaseUrl}/custom-products/${encodeURIComponent(sku)}`, { headers })
      : this.http.put(`${this.adminLiveBaseUrl}/hidden/${encodeURIComponent(sku)}`, {}, { headers });

    req$.pipe(timeout(25000), retry({ count: 2, delay: 2000 })).subscribe({
      next: () => {
        this.isSyncedWithServer.set(true);
        this.syncStatus.set('synced');
        const msg = `Prenda ${sku} eliminada para todo el público.`;
        this.syncMessage.set(msg);
        onResult?.(true, msg);
      },
      error: () => {
        this.syncStatus.set('error');
        const msg = `Error sincronizando eliminación de ${sku}. Intenta de nuevo.`;
        this.syncMessage.set(msg);
        onResult?.(false, msg);
      }
    });
  }

  restoreAllHidden(onResult?: (synced: boolean, msg: string) => void): void {
    this.hiddenSkus.set([]);
    this.saveHiddenSkus([]);

    const headers = this.authHeaders();
    if (!headers) {
      this.syncStatus.set('local-only');
      const msg = 'Restaurado solo localmente. Cierra sesión y vuelve a entrar para sincronizar.';
      this.syncMessage.set(msg);
      onResult?.(false, msg);
      return;
    }

    this.syncStatus.set('syncing');
    this.http
      .delete(`${this.adminLiveBaseUrl}/hidden`, { headers })
      .pipe(timeout(25000), retry({ count: 2, delay: 2000 }))
      .subscribe({
        next: () => {
          this.syncStatus.set('synced');
          const msg = 'Prendas restauradas para todo el público.';
          this.syncMessage.set(msg);
          onResult?.(true, msg);
        },
        error: () => {
          this.syncStatus.set('error');
          const msg = 'Error restaurando en el servidor. Intenta de nuevo.';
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

    const headers = this.authHeaders();
    if (!headers) {
      this.syncStatus.set('local-only');
      const msg = 'Guardado solo localmente: cierra sesión y vuelve a entrar para publicar al público.';
      this.syncMessage.set(msg);
      onResult?.(false, msg);
      return;
    }

    this.syncStatus.set('syncing');
    this.http
      .put(`${this.adminLiveBaseUrl}/overrides/${encodeURIComponent(sku)}`, nextOverride, { headers })
      .pipe(timeout(25000), retry({ count: 2, delay: 2000 }))
      .subscribe({
        next: () => {
          this.isSyncedWithServer.set(true);
          this.syncStatus.set('synced');
          const sizePart = nextOverride.sizeLabel ? ` · Talla ${nextOverride.sizeLabel}` : '';
          const msg = `Sincronizado en vivo ${sku}: Stock ${nextOverride.stock ?? '-'} · $${nextOverride.priceMxn ?? '-'} MXN${sizePart}`;
          this.syncMessage.set(msg);
          onResult?.(true, msg);
        },
        error: () => {
          this.syncStatus.set('error');
          const msg = `No se pudo guardar ${sku} en el servidor. Verifica conexión o vuelve a iniciar sesión.`;
          this.syncMessage.set(msg);
          onResult?.(false, msg);
        }
      });
  }

  findBySlug(slug: string): ProductDetail | undefined {
    return this.allEffectiveProducts().find((p) => p.slug === slug);
  }

  private setupLiveSyncListeners(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.syncFromServer();
      }
    });

    // Periodic lightweight sync so public visitors always see updated stock/prices/sizes
    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.syncFromServer();
      }
    }, 15000);
  }

  private authHeaders(): HttpHeaders | null {
    const token = this.auth.token();
    if (!token || token.startsWith('owner-session-') || token.startsWith('thedocoo-owner-')) {
      return null;
    }
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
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
}
