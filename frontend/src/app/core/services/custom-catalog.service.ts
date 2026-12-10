import { Injectable, computed, signal } from '@angular/core';
import { ProductDetail } from '../models/catalog.models';
import { FALLBACK_PRODUCTS } from './catalog.fallback.data';

const STORAGE_KEY = 'thedocoo_custom_products_v1';
const OVERRIDES_KEY = 'thedocoo_catalog_overrides_v1';
const HIDDEN_SKUS_KEY = 'thedocoo_hidden_skus_v1';

export interface ProductOverride {
  stock?: number;
  priceMxn?: number;
}

/**
 * Manages owner-uploaded garments, deleted/hidden SKUs, and live stock/price
 * overrides for ALL catalog pieces so changes made by the admin appear immediately.
 */
@Injectable({ providedIn: 'root' })
export class CustomCatalogService {
  readonly customProducts = signal<ProductDetail[]>(this.loadFromStorage());
  readonly overrides = signal<Record<string, ProductOverride>>(this.loadOverrides());
  readonly hiddenSkus = signal<string[]>(this.loadHiddenSkus());

  readonly allEffectiveProducts = computed<ProductDetail[]>(() => {
    const map = this.overrides();
    const hidden = new Set(this.hiddenSkus());
    const combined = [...this.customProducts(), ...FALLBACK_PRODUCTS].filter(
      (p) => !hidden.has(p.sku)
    );
    return combined.map((p) => this.applyOverride(p, map[p.sku]));
  });

  addProduct(product: ProductDetail): void {
    const next = [product, ...this.customProducts()];
    this.customProducts.set(next);
    this.saveToStorage(next);
  }

  removeProductBySkuOrId(id: number, sku: string): void {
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
  }

  restoreAllHidden(): void {
    this.hiddenSkus.set([]);
    this.saveHiddenSkus([]);
  }

  setOverride(sku: string, patch: ProductOverride): void {
    const current = { ...this.overrides() };
    const existing = current[sku] || {};
    current[sku] = {
      stock: patch.stock !== undefined ? Math.max(0, Math.floor(patch.stock)) : existing.stock,
      priceMxn: patch.priceMxn !== undefined ? Math.max(0, Math.round(patch.priceMxn)) : existing.priceMxn
    };
    this.overrides.set(current);
    this.saveOverrides(current);
  }

  findBySlug(slug: string): ProductDetail | undefined {
    return this.allEffectiveProducts().find((p) => p.slug === slug);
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
