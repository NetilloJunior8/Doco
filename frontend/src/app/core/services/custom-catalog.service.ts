import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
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
}

interface LiveStateResponse {
  overrides?: Record<string, ProductOverride>;
  hiddenSkus?: string[];
  customProducts?: ProductDetail[];
  serverTime?: number;
}

/**
 * Manages owner-uploaded garments, deleted/hidden SKUs, and live stock/price
 * overrides for ALL catalog pieces with real-time backend synchronization so
 * every public visitor sees admin changes immediately.
 */
@Injectable({ providedIn: 'root' })
export class CustomCatalogService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly customProducts = signal<ProductDetail[]>(this.loadFromStorage());
  readonly overrides = signal<Record<string, ProductOverride>>(this.loadOverrides());
  readonly hiddenSkus = signal<string[]>(this.loadHiddenSkus());
  readonly isSyncedWithServer = signal<boolean>(false);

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
    this.http.get<LiveStateResponse>(url).subscribe({
      next: (state) => {
        if (!state || typeof state !== 'object') return;
        const serverOverrides = state.overrides && typeof state.overrides === 'object' ? state.overrides : {};
        const serverHidden = Array.isArray(state.hiddenSkus) ? state.hiddenSkus : [];
        const serverCustom = Array.isArray(state.customProducts) ? state.customProducts : [];

        const signature = JSON.stringify({ o: serverOverrides, h: serverHidden, c: serverCustom.map((p) => `${p.sku}:${p.stock}:${p.priceMxn}`) });
        this.isSyncedWithServer.set(true);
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
        // Keep cached local state seamlessly when backend is unreachable
      }
    });
  }

  addProduct(product: ProductDetail): void {
    const next = [product, ...this.customProducts().filter((p) => p.sku !== product.sku)];
    this.customProducts.set(next);
    this.saveToStorage(next);

    const headers = this.authHeaders();
    if (headers) {
      this.http
        .post(`${this.adminLiveBaseUrl}/custom-products`, product, { headers })
        .subscribe({
          next: () => this.isSyncedWithServer.set(true),
          error: () => {}
        });
    }
  }

  removeProductBySkuOrId(id: number, sku: string): void {
    const isCustom = this.customProducts().some((p) => p.id === id && p.sku === sku);
    const headers = this.authHeaders();

    if (isCustom) {
      const next = this.customProducts().filter((p) => p.id !== id);
      this.customProducts.set(next);
      this.saveToStorage(next);

      if (headers) {
        this.http
          .delete(`${this.adminLiveBaseUrl}/custom-products/${encodeURIComponent(sku)}`, { headers })
          .subscribe({ next: () => {}, error: () => {} });
      }
    } else {
      const nextHidden = Array.from(new Set([...this.hiddenSkus(), sku]));
      this.hiddenSkus.set(nextHidden);
      this.saveHiddenSkus(nextHidden);

      if (headers) {
        this.http
          .put(`${this.adminLiveBaseUrl}/hidden/${encodeURIComponent(sku)}`, {}, { headers })
          .subscribe({ next: () => {}, error: () => {} });
      }
    }
  }

  restoreAllHidden(): void {
    this.hiddenSkus.set([]);
    this.saveHiddenSkus([]);

    const headers = this.authHeaders();
    if (headers) {
      this.http
        .delete(`${this.adminLiveBaseUrl}/hidden`, { headers })
        .subscribe({ next: () => {}, error: () => {} });
    }
  }

  setOverride(sku: string, patch: ProductOverride): void {
    const current = { ...this.overrides() };
    const existing = current[sku] || {};
    const nextOverride: ProductOverride = {
      stock: patch.stock !== undefined ? Math.max(0, Math.floor(patch.stock)) : existing.stock,
      priceMxn: patch.priceMxn !== undefined ? Math.max(0, Math.round(patch.priceMxn)) : existing.priceMxn
    };
    current[sku] = nextOverride;
    this.overrides.set(current);
    this.saveOverrides(current);

    const headers = this.authHeaders();
    if (headers) {
      this.http
        .put(`${this.adminLiveBaseUrl}/overrides/${encodeURIComponent(sku)}`, nextOverride, { headers })
        .subscribe({
          next: () => this.isSyncedWithServer.set(true),
          error: () => {}
        });
    }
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

    // Periodic lightweight sync so public visitors always see updated stock/prices
    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.syncFromServer();
      }
    }, 20000);
  }

  private authHeaders(): HttpHeaders | null {
    const token = this.auth.token();
    if (!token || token.startsWith('thedocoo-owner-')) {
      return null;
    }
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  private applyOverride(p: ProductDetail, ov?: ProductOverride): ProductDetail {
    if (!ov) return p;
    return {
      ...p,
      stock: ov.stock !== undefined ? ov.stock : p.stock,
      priceMxn: ov.priceMxn !== undefined ? ov.priceMxn : p.priceMxn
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
