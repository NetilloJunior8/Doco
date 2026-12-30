import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { ProductSummary } from '../../core/models/catalog.models';
import { QuickViewService } from '../../core/services/quick-view.service';
import { SoundFxService } from '../../core/services/sound-fx.service';

export function toGridThumbUrl(url?: string | null): string {
  if (!url) return '';
  if (
    url.startsWith('data:') ||
    url.startsWith('blob:') ||
    url.startsWith('http://') ||
    url.startsWith('https://')
  ) {
    return url;
  }
  if (url.startsWith('/assets/archive/') && url.endsWith('_cutout.webp')) {
    return url.slice(0, -'_cutout.webp'.length) + '_cutout_thumb.webp';
  }
  return url;
}

@Component({
  selector: 'doco-product-card',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article
      class="yeezy-item"
      [class.is-out-of-stock]="product().stock === 0"
      [class.has-back]="!!product().secondaryImageUrl"
      [class.is-cluster-cover]="clusterCount() > 1"
      [class.is-cluster-expanded]="clusterCount() > 1 && clusterExpanded()"
      [class.is-cluster-variant]="isClusterVariant()"
      (mouseenter)="activateBack()"
      (touchstart)="activateBack()"
      (focusin)="activateBack()"
      (click)="handleClick()"
      role="button"
      tabindex="0"
      [attr.aria-label]="ariaText()"
    >
      @if (clusterCount() > 1 && clusterExpanded()) {
        <button
          type="button"
          class="cluster-collapse-btn font-mono"
          (click)="onCollapseClick($event)"
          aria-label="Ocultar variantes"
          title="Ocultar grupo"
        >
          −
        </button>
      }

      <!-- FLOATING GARMENT CUTOUT CANVAS WITH ZERO-STUTTER GPU CROSSFADE -->
      <div class="yeezy-item__stage">
        @if (frontUrl()) {
          <img
            class="yeezy-item__img yeezy-item__img--front"
            [src]="frontUrl()"
            [alt]="product().title + ' - Frente'"
            (error)="onImgError($event, product().primaryImageUrl)"
            [attr.loading]="priority() ? 'eager' : 'lazy'"
            [attr.fetchpriority]="priority() ? 'high' : 'auto'"
            decoding="async"
          />

          @if (backReady() && backUrl()) {
            <img
              class="yeezy-item__img yeezy-item__img--back"
              [src]="backUrl()"
              [alt]="product().title + ' - Espalda'"
              (error)="onImgError($event, product().secondaryImageUrl)"
              decoding="async"
            />
          }
        } @else {
          <div class="yeezy-item__fallback font-mono">THEDOCOO</div>
        }
      </div>

      <!-- CENTERED MONOSPACE SKU (YEEZY STYLE: WJ-02 / DOCO-01) -->
      <div class="yeezy-item__label font-mono">
        <span class="yeezy-sku">{{ yeezySku() }}</span>
        @if (clusterCount() > 1 && !clusterExpanded()) {
          <span class="yeezy-cluster-tag">
            {{ clusterLabel() || 'ACCESORIOS' }} · +{{ clusterCount() - 1 }}
          </span>
        } @else if (product().stock === 0) {
          <span class="yeezy-soldout-tag">AGOTADO</span>
        }
      </div>
    </article>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      min-width: 0;
    }

    .yeezy-item {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      min-width: 0;
      cursor: pointer;
      user-select: none;
      background: transparent;
      outline: none;
      padding: clamp(0.5rem, 1.5vw, 1.25rem) 0.5rem;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
      content-visibility: auto;
      contain-intrinsic-size: auto 210px;
      contain: layout style;
      transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.4, 1);
    }

    .yeezy-item.is-cluster-variant {
      animation: yzyVariantIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes yzyVariantIn {
      from {
        opacity: 0;
        transform: translateX(-10px) scale(0.96);
      }
      to {
        opacity: 1;
        transform: translateX(0) scale(1);
      }
    }

    .cluster-collapse-btn {
      position: absolute;
      top: 4px;
      right: 4px;
      z-index: 6;
      width: 22px;
      height: 22px;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--bg-void);
      border: 1px solid var(--border-strong);
      color: var(--text-bone);
      font-size: 0.8rem;
      line-height: 1;
      cursor: pointer;
    }

    .cluster-collapse-btn:hover {
      background: var(--text-bone);
      color: var(--bg-void);
    }

    .yeezy-item:hover,
    .yeezy-item:active {
      transform: translateY(-3px);
    }

    .yeezy-item:hover .yeezy-item__img,
    .yeezy-item:active .yeezy-item__img {
      transform: scale(1.04);
    }

    .yeezy-item:hover .yeezy-item__img--back,
    .yeezy-item:active .yeezy-item__img--back {
      opacity: 1;
    }

    .yeezy-item.has-back:hover .yeezy-item__img--front,
    .yeezy-item.has-back:active .yeezy-item__img--front {
      opacity: 0;
    }

    .yeezy-item.is-out-of-stock .yeezy-item__img {
      filter: grayscale(100%) opacity(0.42);
    }

    .yeezy-item.is-out-of-stock .yeezy-sku {
      text-decoration: line-through;
      color: var(--text-dim);
    }

    .yeezy-item__stage {
      position: relative;
      width: 100%;
      aspect-ratio: 1 / 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      overflow: hidden;
    }

    .yeezy-item__img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      transition: opacity 0.2s cubic-bezier(0.2, 0.8, 0.4, 1), transform 0.2s cubic-bezier(0.2, 0.8, 0.4, 1);
      pointer-events: none;
    }

    .yeezy-item__img--front {
      opacity: 1;
      z-index: 1;
    }

    .yeezy-item__img--back {
      opacity: 0;
      z-index: 2;
    }

    .yeezy-item__fallback {
      font-size: 0.75rem;
      color: var(--text-muted);
      letter-spacing: 0.12em;
    }

    /* CENTERED MONOSPACE CODE (EXACT YEEZY REFERENCE: BD-10, WJ-02) */
    .yeezy-item__label {
      margin-top: 0.85rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.2rem;
      font-size: 0.75rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      text-align: center;
    }

    .yeezy-sku {
      font-weight: 500;
      color: var(--text-bone);
    }

    .yeezy-cluster-tag {
      font-size: 0.56rem;
      letter-spacing: 0.12em;
      color: var(--text-muted);
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 1px;
    }

    .yeezy-soldout-tag {
      font-size: 0.58rem;
      letter-spacing: 0.14em;
      color: var(--text-dim);
    }
  `]
})
export class DocoProductCardComponent {
  readonly product = input.required<ProductSummary>();
  readonly priority = input<boolean>(false);
  readonly clusterLabel = input<string | null>(null);
  readonly clusterCount = input<number>(0);
  readonly clusterExpanded = input<boolean>(false);
  readonly isClusterVariant = input<boolean>(false);
  readonly clusterToggle = output<void>();

  private readonly quickView = inject(QuickViewService);
  private readonly soundFx = inject(SoundFxService);

  readonly backReady = signal(false);

  readonly frontUrl = computed(() => toGridThumbUrl(this.product().primaryImageUrl));
  readonly backUrl = computed(() => toGridThumbUrl(this.product().secondaryImageUrl));

  readonly yeezySku = computed(() => {
    const raw = this.product().sku || 'DOCO';
    return raw.replace('DOCO-ARC-', 'DOCO-');
  });

  readonly ariaText = computed(() => {
    if (this.clusterCount() > 1 && !this.clusterExpanded()) {
      return `${this.clusterLabel() || 'Accesorios'}: ver ${this.clusterCount()} piezas`;
    }
    return this.product().title;
  });

  activateBack(): void {
    if (!this.backReady() && this.product().secondaryImageUrl) {
      this.backReady.set(true);
    }
  }

  onCollapseClick(event: Event): void {
    event.stopPropagation();
    this.soundFx.playClick();
    this.clusterToggle.emit();
  }

  handleClick(): void {
    this.soundFx.playClick();
    if (this.clusterCount() > 1 && !this.clusterExpanded()) {
      this.clusterToggle.emit();
      return;
    }
    this.quickView.open(this.product());
  }

  onImgError(event: Event, originalUrl?: string | null): void {
    const img = event.target as HTMLImageElement;
    if (!img) return;
    if (
      originalUrl &&
      img.src.includes('_cutout_thumb.webp') &&
      !img.dataset['thumbFallback']
    ) {
      img.dataset['thumbFallback'] = '1';
      img.src = originalUrl;
      return;
    }
    if (!img.dataset['fallbackApplied']) {
      img.dataset['fallbackApplied'] = '1';
      img.src = '/assets/brand/doco-logo-light.png';
      img.style.opacity = '0.25';
    }
  }
}
