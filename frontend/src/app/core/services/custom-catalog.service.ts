import { Injectable, signal } from '@angular/core';
import { ProductDetail } from '../models/catalog.models';

const STORAGE_KEY = 'thedocoo_custom_products_v1';

/**
 * Stores owner-uploaded garments locally so newly added pieces and photos
 * appear immediately in the live catalog even when the backend is asleep.
 */
@Injectable({ providedIn: 'root' })
export class CustomCatalogService {
  readonly customProducts = signal<ProductDetail[]>(this.loadFromStorage());

  addProduct(product: ProductDetail): void {
    const next = [product, ...this.customProducts()];
    this.customProducts.set(next);
    this.saveToStorage(next);
  }

  removeProduct(id: number): void {
    const next = this.customProducts().filter((p) => p.id !== id);
    this.customProducts.set(next);
    this.saveToStorage(next);
  }

  findBySlug(slug: string): ProductDetail | undefined {
    return this.customProducts().find((p) => p.slug === slug);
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
}
