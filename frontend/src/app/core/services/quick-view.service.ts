import { Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { ProductDetail, ProductSummary } from '../models/catalog.models';
import { getFallbackProductBySlug } from './catalog.fallback.data';
import { CustomCatalogService } from './custom-catalog.service';
import { SoundFxService } from './sound-fx.service';

@Injectable({ providedIn: 'root' })
export class QuickViewService {
  private readonly soundFx = inject(SoundFxService);
  private readonly customCatalog = inject(CustomCatalogService);

  readonly isOpen = signal(false);
  readonly summary = signal<ProductSummary | null>(null);
  readonly detail = signal<ProductDetail | null>(null);

  // Backward-compatibility signal
  readonly product = this.summary;

  private detailSub: Subscription | null = null;

  open(product: ProductSummary | ProductDetail): void {
    this.detailSub?.unsubscribe();
    this.detailSub = null;

    let targetSku = '';

    if ('images' in product && Array.isArray((product as ProductDetail).images)) {
      const fullDetail = product as ProductDetail;
      targetSku = fullDetail.sku;
      this.detail.set(fullDetail);
      this.summary.set({
        id: fullDetail.id,
        sku: fullDetail.sku,
        title: fullDetail.title,
        slug: fullDetail.slug,
        priceMxn: fullDetail.priceMxn,
        compareAtPriceMxn: fullDetail.compareAtPriceMxn,
        sizeLabel: fullDetail.sizeLabel,
        styleEra: fullDetail.styleEra,
        conditionGrade: fullDetail.conditionGrade,
        stock: fullDetail.stock,
        dropTag: fullDetail.dropTag,
        featured: fullDetail.featured,
        categoryName: fullDetail.category.name,
        categorySlug: fullDetail.category.slug,
        brandName: fullDetail.brand.name,
        brandSlug: fullDetail.brand.slug,
        primaryImageUrl: fullDetail.images[0]?.imageUrl ?? null,
        secondaryImageUrl: fullDetail.images[1]?.imageUrl ?? null,
        imagesCount: fullDetail.images.length,
        itemKind: fullDetail.itemKind,
        accessoryGroup: fullDetail.accessoryGroup ?? null
      });
    } else {
      const sum = product as ProductSummary;
      targetSku = sum.sku;
      this.summary.set(sum);
      const found =
        this.customCatalog.findBySlug(sum.slug) || getFallbackProductBySlug(sum.slug);
      this.detail.set(found || null);
    }

    this.isOpen.set(true);
    this.soundFx.playVault();

    // Hydrate full multi-image detail on-demand for custom garments loaded via lightweight projection
    const currentDetail = this.detail();
    if (
      targetSku &&
      (!currentDetail || (!currentDetail.description && currentDetail.images.length <= 1))
    ) {
      this.detailSub = this.customCatalog.loadFullProductDetail(targetSku).subscribe((full) => {
        if (full && this.isOpen() && this.summary()?.sku === targetSku) {
          this.detail.set(full);
        }
      });
    }
  }

  close(): void {
    this.detailSub?.unsubscribe();
    this.detailSub = null;
    this.isOpen.set(false);
    this.summary.set(null);
    this.detail.set(null);
    this.soundFx.playClick();
  }
}
