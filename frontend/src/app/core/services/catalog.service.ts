import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  Brand,
  Category,
  PageResponse,
  ProductDetail,
  ProductFilter,
  ProductSummary
} from '../models/catalog.models';
import {
  FALLBACK_BRANDS,
  FALLBACK_CATEGORIES,
  toProductSummary
} from './catalog.fallback.data';
import { CustomCatalogService } from './custom-catalog.service';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly customCatalog = inject(CustomCatalogService);

  getCategories(): Observable<Category[]> {
    const map = new Map<string, Category>();
    for (const c of FALLBACK_CATEGORIES) map.set(c.slug, c);
    for (const p of this.customCatalog.allEffectiveProducts()) {
      if (p.category?.slug && !map.has(p.category.slug)) {
        map.set(p.category.slug, p.category);
      }
    }
    return of(Array.from(map.values()));
  }

  getBrands(): Observable<Brand[]> {
    const map = new Map<string, Brand>();
    for (const b of FALLBACK_BRANDS) map.set(b.slug, b);
    for (const p of this.customCatalog.allEffectiveProducts()) {
      if (p.brand?.slug && !map.has(p.brand.slug)) {
        map.set(p.brand.slug, p.brand);
      }
    }
    return of(Array.from(map.values()));
  }

  searchProducts(filter: ProductFilter = {}): Observable<PageResponse<ProductSummary>> {
    let filtered = [...this.customCatalog.allEffectiveProducts()];

    if (filter.category) {
      const cat = filter.category.toLowerCase().trim();
      filtered = filtered.filter(
        (p) => p.category.slug.toLowerCase() === cat || p.category.name.toLowerCase() === cat
      );
    }

    if (filter.brand) {
      const br = filter.brand.toLowerCase().trim();
      filtered = filtered.filter(
        (p) => p.brand.slug.toLowerCase() === br || p.brand.name.toLowerCase() === br
      );
    }

    if (filter.era) {
      filtered = filtered.filter((p) => p.styleEra === filter.era);
    }

    if (filter.size) {
      const qSize = filter.size.toUpperCase();
      filtered = filtered.filter((p) => p.sizeLabel.toUpperCase().includes(qSize));
    }

    if (filter.inStockOnly) {
      filtered = filtered.filter((p) => p.stock > 0);
    }

    if (filter.featuredOnly) {
      filtered = filtered.filter((p) => p.featured);
    }

    if (filter.search) {
      const q = filter.search.toLowerCase().trim();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.name.toLowerCase().includes(q) ||
          p.category.name.toLowerCase().includes(q) ||
          (p.accessoryGroup || '').toLowerCase().includes(q)
      );
    }

    if (filter.sort === 'price_asc') {
      filtered.sort((a, b) => a.priceMxn - b.priceMxn);
    } else if (filter.sort === 'price_desc') {
      filtered.sort((a, b) => b.priceMxn - a.priceMxn);
    } else if (filter.sort === 'newest') {
      filtered.sort((a, b) => b.id - a.id);
    }

    const page = Math.max(0, filter.page ?? 0);
    const size = Math.max(1, filter.pageSize ?? 24);
    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    const paged = filtered.slice(page * size, page * size + size);

    return of({
      items: paged.map(toProductSummary),
      page,
      size,
      totalElements,
      totalPages,
      hasNext: page + 1 < totalPages
    });
  }

  getProductBySlug(slug: string): Observable<ProductDetail> {
    const found = this.customCatalog.findBySlug(slug.toLowerCase().trim());
    if (found) return of(found);
    return throwError(() => new Error('Pieza no encontrada'));
  }
}
