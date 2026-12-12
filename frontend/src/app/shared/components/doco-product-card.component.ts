import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input
} from '@angular/core';
import { ProductSummary } from '../../core/models/catalog.models';
import { QuickViewService } from '../../core/services/quick-view.service';
import { SoundFxService } from '../../core/services/sound-fx.service';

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
      (click)="handleClick()"
      role="button"
      tabindex="0"
      [attr.aria-label]="product().title"
    >
      <!-- FLOATING GARMENT CUTOUT CANVAS WITH ZERO-STUTTER GPU CROSSFADE -->
      <div class="yeezy-item__stage">
        @if (product().primaryImageUrl) {
          <img
            class="yeezy-item__img yeezy-item__img--front"
            [src]="product().primaryImageUrl"
            [alt]="product().title + ' - Frente'"
            (error)="onImgError($event)"
            [attr.loading]="priority() ? 'eager' : 'lazy'"
            [attr.fetchpriority]="priority() ? 'high' : 'auto'"
            decoding="async"
          />

          @if (product().secondaryImageUrl) {
            <img
              class="yeezy-item__img yeezy-item__img--back"
              [src]="product().secondaryImageUrl"
              [alt]="product().title + ' - Espalda'"
              (error)="onImgError($event)"
              loading="lazy"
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
        @if (product().stock === 0) {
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

  private readonly quickView = inject(QuickViewService);
  private readonly soundFx = inject(SoundFxService);

  readonly yeezySku = computed(() => {
    const raw = this.product().sku;
    return raw.replace('DOCO-ARC-', 'DOCO-');
  });

  onImgError(e: Event): void {
    const el = e.target as HTMLImageElement;
    if (el && el.src.includes('_cutout.webp')) {
      el.src = el.src.replace('_cutout.webp', '.webp');
    }
  }

  handleClick(): void {
    this.soundFx.playClick();
    this.quickView.open(this.product());
  }
}
