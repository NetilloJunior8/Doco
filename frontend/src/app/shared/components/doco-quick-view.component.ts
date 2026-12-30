import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { ProductDetail, ProductSummary } from '../../core/models/catalog.models';
import { CartService } from '../../core/services/cart.service';
import { QuickViewService } from '../../core/services/quick-view.service';
import { SoundFxService } from '../../core/services/sound-fx.service';
import { WhatsAppService } from '../../core/services/whatsapp.service';
import { formatCondition, formatEra, formatMxn } from '../../core/utils/formatters';
import {
  parseSizeOptions
} from '../../core/utils/size-availability';

@Component({
  selector: 'doco-quick-view',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (quickView.isOpen()) {
      <div class="yeezy-view" [class.is-out-of-stock]="itemStock() === 0" role="dialog" aria-modal="true" [attr.aria-label]="itemTitle()">
        <!-- TOP MINIMAL NAV (< on left, bag on right) -->
        <header class="yeezy-view__top font-mono">
          <button
            type="button"
            class="yeezy-back-btn"
            (click)="quickView.close()"
            aria-label="Volver al catálogo"
            title="Volver"
          >
            <span class="back-arrow">‹</span>
          </button>

          <button
            type="button"
            class="yeezy-view-bag"
            (click)="openBag()"
            aria-label="Abrir bolsa"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span>({{ cart.itemCount() }})</span>
          </button>
        </header>

        <!-- MAIN STAGE (CAROUSEL WITH LEFT/RIGHT ARROWS) -->
        <main class="yeezy-view__stage">
          <div class="carousel-container">
            <!-- Left Arrow -->
            <button
              type="button"
              class="carousel-nav-btn carousel-nav-btn--prev"
              [disabled]="currentSlideIndex() === 0"
              (click)="prevSlide()"
              aria-label="Imagen anterior"
            >
              ‹
            </button>

            <!-- Image Viewport with Preloaded Slides, Touch Swipe & Interactive Zoom -->
            <div
              class="image-viewport"
              (touchstart)="onTouchStart($event)"
              (touchmove)="onTouchMove($event)"
              (touchend)="onTouchEnd($event)"
              (mousemove)="onMouseMove($event)"
              (click)="handleViewportClick()"
              [class.is-zoomed]="isZoomed()"
            >
              @for (slide of slideList(); track slide.url; let i = $index) {
                <img
                  [src]="slide.url"
                  [alt]="itemTitle() + ' - ' + slide.type"
                  class="yeezy-slide-img"
                  [class.is-active]="currentSlideIndex() === i"
                  [style.transformOrigin]="isZoomed() && currentSlideIndex() === i ? zoomOrigin() : '50% 50%'"
                  (error)="onImgError($event)"
                  [attr.loading]="i === 0 ? 'eager' : 'lazy'"
                  decoding="async"
                />
              }

              @if (slideList().length === 0) {
                <div class="slide-placeholder font-mono">THEDOCOO ARCHIVE</div>
              }

              <!-- Tag indicator for current view type -->
              <span class="slide-type-tag font-mono">
                {{ slideLabel(currentSlideIndex()) }}
              </span>

              <!-- Subtle Zoom Toggle Button -->
              <button
                type="button"
                class="zoom-toggle-btn font-mono"
                [class.is-active]="isZoomed()"
                (click)="$event.stopPropagation(); toggleZoom()"
                [attr.aria-label]="isZoomed() ? 'Alejar' : 'Acercar'"
              >
                {{ isZoomed() ? 'ZOOM [−]' : 'ZOOM [+]' }}
              </button>
            </div>

            <!-- Right Arrow -->
            <button
              type="button"
              class="carousel-nav-btn carousel-nav-btn--next"
              [disabled]="currentSlideIndex() >= slideList().length - 1"
              (click)="nextSlide()"
              aria-label="Siguiente imagen"
            >
              ›
            </button>
          </div>

          <!-- HORIZONTAL THUMBNAIL SELECTOR (STRICTLY LEFT TO RIGHT) -->
          @if (slideList().length > 1) {
            <div class="carousel-thumbs font-mono" role="tablist" aria-label="Vistas del artículo">
              @for (slide of slideList(); track slide.url; let i = $index) {
                <button
                  type="button"
                  class="thumb-pill"
                  [class.is-active]="currentSlideIndex() === i"
                  (click)="goToSlide(i)"
                  [attr.aria-label]="'Ver ' + slide.type"
                >
                  <img [src]="slide.url" [alt]="slide.type" class="thumb-mini-img" (error)="onImgError($event)" />
                  <span class="thumb-lbl">{{ slideShortLabel(slide, i) }}</span>
                </button>
              }
            </div>
          }

          <!-- DOT INDICATORS (YEEZY EXACT STYLE) -->
          @if (slideList().length > 1) {
            <div class="carousel-dots font-mono" role="tablist">
              @for (slide of slideList(); track $index; let i = $index) {
                <button
                  type="button"
                  class="dot-btn"
                  [class.is-active]="currentSlideIndex() === i"
                  (click)="goToSlide(i)"
                  [attr.aria-label]="'Ver imagen ' + (i + 1)"
                >
                  •
                </button>
              }
            </div>
          }

          <!-- CENTERED SKU & DETAILS (EXACT YEEZY REFERENCE: WJ-02) -->
          <div class="yeezy-info font-mono">
            <h1 class="yeezy-code">{{ yeezyCode() }}</h1>
            <div class="yeezy-subhead">
              <span>{{ itemTitle() }}</span>
            </div>
            <div class="yeezy-talla">
              <span>{{ isSoldOut() ? 'AGOTADO' : (itemStock() === 1 ? 'DISPONIBLE' : itemStock() + ' EN STOCK') }}</span>
              <span class="sep">·</span>
              <span class="yeezy-price">{{ itemPriceFormatted() }}</span>
            </div>

            <!-- CUSTOMER SIZE SELECTOR (CLOTHING, PANTS, CUSTOM & UNITALLA) -->
            <div class="size-selector" role="radiogroup" aria-label="Seleccionar talla">
              <span class="size-selector__label">TALLA:</span>
              <div class="size-selector__pills">
                @for (sz of displaySizes(); track sz) {
                  <button
                    type="button"
                    class="size-pill"
                    [class.is-selected]="selectedSize() === sz && isSizeAvailable(sz)"
                    [class.is-soldout]="!isSizeAvailable(sz)"
                    [disabled]="!isSizeAvailable(sz)"
                    (click)="selectSize(sz)"
                    [attr.aria-checked]="selectedSize() === sz"
                    [attr.aria-label]="'Talla ' + sz + (isSizeAvailable(sz) ? ' disponible' : ' agotada')"
                  >
                    <span>{{ sz }}</span>
                  </button>
                }
              </div>
            </div>
          </div>

          <!-- ORDER ACTIONS (BLACK RECTANGLE BUTTON YEEZY STYLE) -->
          <div class="yeezy-order-box font-mono">
            <!-- Solid Black Button (Inverse in Dark Mode) -->
            <button
              type="button"
              class="yeezy-btn-add"
              [class.is-added]="recentlyAdded()"
              [disabled]="isSoldOut()"
              (click)="addToBag()"
            >
              {{ isSoldOut() ? 'AGOTADO (SIN STOCK)' : (recentlyAdded() ? 'AGREGADA A LA BOLSA (' + selectedSize() + ')' : 'AGREGAR A LA BOLSA · ' + selectedSize()) }}
            </button>

            <!-- Direct WhatsApp Order Button -->
            <button
              type="button"
              class="yeezy-btn-wa"
              [disabled]="isSoldOut()"
              (click)="orderWhatsApp()"
            >
              <span>PEDIR POR WHATSAPP</span>
              <span>↗</span>
            </button>

            <!-- Collapsible Information Link (Yeezy Style) -->
            <button
              type="button"
              class="yeezy-info-toggle"
              (click)="toggleInformation()"
            >
              INFORMATION {{ infoExpanded() ? '−' : '+' }}
            </button>

            @if (infoExpanded()) {
              <div class="yeezy-info-content">
                <div class="info-line">
                  <span class="info-k">MEDIDAS EXACTAS:</span>
                  <span class="info-v">{{ itemMeasurements() || 'Pecho 56cm · Largo 72cm' }}</span>
                </div>
                <div class="info-line">
                  <span class="info-k">ESTADO VINTAGE:</span>
                  <span class="info-v">{{ itemCondition() }}</span>
                </div>
                <div class="info-line">
                  <span class="info-k">ERA / ESTILO:</span>
                  <span class="info-v">{{ itemEra() }}</span>
                </div>
                <div class="info-line">
                  <span class="info-k">ENTREGA LOCAL:</span>
                  <span class="info-v">Entrega personal en Culiacán, Sinaloa</span>
                </div>
                <div class="info-line">
                  <span class="info-k">MÉTODOS DE PAGO:</span>
                  <span class="info-v">Efectivo al recibir, SPEI directo y depósito OXXO</span>
                </div>
                <div class="info-line">
                  <span class="info-k">APARTADOS:</span>
                  <span class="info-v">Aparta cualquier pieza con el 30% vía WhatsApp</span>
                </div>
                <div class="info-line">
                  <span class="info-k">WHATSAPP OFICIAL:</span>
                  <span class="info-v">+52 667 127 8576</span>
                </div>
              </div>
            }
          </div>
        </main>
      </div>
    }
  `,
  styles: [`
    .yeezy-view {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: var(--bg-void);
      display: flex;
      flex-direction: column;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      overflow-x: hidden;
      width: 100vw;
      min-height: 100vh;
      min-height: 100dvh;
      box-sizing: border-box;
      animation: yeezyFadeIn 0.16s ease-out;
    }

    @keyframes yeezyFadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    /* TOP BAR WITH < AND BAG (ALWAYS FIXED AT TOP) */
    .yeezy-view__top {
      position: sticky;
      top: 0;
      z-index: 30;
      background: var(--bg-void);
      display: flex;
      justify-content: space-between;
      align-items: center;
      height: 52px;
      padding: 0 clamp(1.2rem, 3.5vw, 3rem);
      width: 100%;
      box-sizing: border-box;
      flex-shrink: 0;
    }

    .yeezy-back-btn {
      background: transparent;
      border: none;
      color: var(--text-bone);
      cursor: pointer;
      font-size: 2rem;
      line-height: 1;
      padding: 0.25rem 0.5rem 0.25rem 0;
      transition: opacity 0.15s ease;
    }

    .yeezy-back-btn:hover {
      opacity: 0.6;
    }

    .back-arrow {
      font-weight: 300;
    }

    .yeezy-view-bag {
      background: transparent;
      border: none;
      color: var(--text-bone);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.75rem;
      letter-spacing: 0.08em;
      transition: opacity 0.15s ease;
    }

    .yeezy-view-bag:hover {
      opacity: 0.7;
    }

    /* MAIN STAGE */
    .yeezy-view__stage {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      padding: 0.5rem clamp(1rem, 3vw, 2.5rem) 4rem;
      box-sizing: border-box;
      width: 100%;
      max-width: 900px;
      margin: 0 auto;
    }

    /* CAROUSEL */
    .carousel-container {
      position: relative;
      width: 100%;
      max-width: 580px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .carousel-nav-btn {
      background: transparent;
      border: none;
      color: var(--text-bone);
      cursor: pointer;
      font-size: 2.2rem;
      line-height: 1;
      padding: 1rem;
      user-select: none;
      transition: opacity 0.15s ease;
      z-index: 10;
    }

    .carousel-nav-btn:hover:not(:disabled) {
      opacity: 0.5;
    }

    .carousel-nav-btn:disabled {
      opacity: 0.15;
      cursor: default;
    }

    .image-viewport {
      position: relative;
      width: 100%;
      max-width: 480px;
      aspect-ratio: 4 / 5;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      cursor: zoom-in;
      user-select: none;
      touch-action: pan-y;
    }

    .image-viewport.is-zoomed {
      cursor: zoom-out;
      touch-action: none;
    }

    /* ALL SLIDES STACKED IN DOM FOR INSTANT FLIP */
    .yeezy-slide-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      opacity: 0;
      transition: opacity 0.18s ease, transform 0.2s ease;
      pointer-events: none;
    }

    .yeezy-slide-img.is-active {
      opacity: 1;
      z-index: 2;
    }

    .image-viewport.is-zoomed .yeezy-slide-img.is-active {
      transform: scale(2.1);
    }

    .slide-placeholder {
      font-size: 0.75rem;
      color: var(--text-muted);
      letter-spacing: 0.12em;
    }

    .slide-type-tag {
      position: absolute;
      bottom: 8px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 0.62rem;
      letter-spacing: 0.12em;
      color: var(--text-dim);
      text-transform: uppercase;
      pointer-events: none;
      z-index: 5;
    }

    .zoom-toggle-btn {
      position: absolute;
      top: 8px;
      right: 8px;
      background: var(--bg-void);
      border: 1px solid var(--border-strong);
      color: var(--text-bone);
      font-size: 0.6rem;
      letter-spacing: 0.1em;
      padding: 4px 8px;
      cursor: pointer;
      z-index: 10;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }

    .zoom-toggle-btn.is-active {
      background: var(--text-bone);
      color: var(--bg-void);
      border-color: var(--text-bone);
    }

    .zoom-toggle-btn:hover {
      border-color: var(--text-bone);
    }

    /* HORIZONTAL THUMBNAILS (LTR STRIP) */
    .carousel-thumbs {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      margin: 0.75rem 0 0.5rem;
      flex-wrap: wrap;
      max-width: 100%;
    }

    .thumb-pill {
      background: transparent;
      border: 1px solid var(--border-subtle);
      color: var(--text-dim);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.25rem 0.55rem;
      font-size: 0.62rem;
      letter-spacing: 0.08em;
      transition: all 0.15s ease;
      user-select: none;
    }

    .thumb-pill:hover {
      border-color: var(--text-bone);
      color: var(--text-bone);
    }

    .thumb-pill.is-active {
      border-color: var(--text-bone);
      color: var(--text-bone);
      background: rgba(255, 255, 255, 0.08);
    }

    .thumb-mini-img {
      width: 22px;
      height: 22px;
      object-fit: contain;
      display: block;
    }

    .thumb-lbl {
      text-transform: uppercase;
      font-weight: 500;
    }

    /* DOTS (YEEZY STYLE: • • •) */
    .carousel-dots {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.65rem;
      margin: 0.75rem 0 1.25rem;
    }

    .dot-btn {
      background: transparent;
      border: none;
      color: var(--text-dim);
      cursor: pointer;
      font-size: 1.4rem;
      line-height: 1;
      padding: 0.2rem 0.35rem;
      transition: color 0.15s ease;
    }

    .dot-btn.is-active {
      color: var(--text-bone);
    }

    /* INFO BLOCK */
    .yeezy-info {
      text-align: center;
      margin-bottom: 1.5rem;
      width: 100%;
    }

    .yeezy-code {
      font-size: clamp(1rem, 2.5vw, 1.3rem);
      font-weight: 500;
      letter-spacing: 0.12em;
      margin: 0 0 0.35rem 0;
      color: var(--text-bone);
      text-transform: uppercase;
    }

    .yeezy-subhead {
      font-size: 0.75rem;
      color: var(--text-muted);
      letter-spacing: 0.08em;
      margin-bottom: 0.4rem;
      text-transform: uppercase;
    }

    .yeezy-talla {
      font-size: 0.7rem;
      color: var(--text-dim);
      letter-spacing: 0.08em;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }

    .yeezy-talla .sep {
      color: var(--border-subtle);
    }

    .yeezy-price {
      color: var(--text-bone);
      font-weight: 700;
    }

    /* CUSTOMER S / M / L SIZE SELECTOR */
    .size-selector {
      margin-top: 1.05rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
    }

    .size-selector__label {
      font-size: 0.62rem;
      letter-spacing: 0.14em;
      color: var(--text-dim);
      text-transform: uppercase;
    }

    .size-selector__pills {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.45rem;
      max-width: 340px;
    }

    .size-pill {
      min-width: 44px;
      height: 35px;
      padding: 0 0.7rem;
      white-space: nowrap;
      background: transparent;
      border: 1px solid var(--border-strong);
      color: var(--text-bone);
      font-family: inherit;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      cursor: pointer;
      transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
    }

    .size-pill:hover:not(:disabled) {
      border-color: var(--text-bone);
    }

    .size-pill.is-selected {
      background: var(--text-bone);
      color: var(--bg-void);
      border-color: var(--text-bone);
    }

    .size-pill.is-soldout,
    .size-pill:disabled {
      opacity: 0.34;
      text-decoration: line-through;
      border-color: var(--border-subtle);
      color: var(--text-dim);
      cursor: not-allowed;
    }

    .yeezy-view.is-out-of-stock .yeezy-slide-img {
      filter: grayscale(100%) opacity(0.48);
    }

    .yeezy-view.is-out-of-stock .yeezy-code,
    .yeezy-view.is-out-of-stock .yeezy-subhead {
      text-decoration: line-through;
      color: var(--text-dim);
    }

    .yeezy-btn-add:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    /* ORDER BOX */
    .yeezy-order-box {
      width: 100%;
      max-width: 360px;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      align-items: stretch;
    }

    .yeezy-btn-add {
      background: var(--text-bone);
      color: var(--bg-void);
      border: 1px solid var(--text-bone);
      padding: 0.95rem 1.25rem;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      cursor: pointer;
      transition: opacity 0.15s ease, background 0.15s ease;
      width: 100%;
    }

    .yeezy-btn-add:hover {
      opacity: 0.85;
    }

    .yeezy-btn-add.is-added {
      background: #555555;
      color: #ffffff;
      border-color: #555555;
    }

    .yeezy-btn-wa {
      background: transparent;
      color: var(--text-bone);
      border: 1px solid var(--border-subtle);
      padding: 0.85rem 1.25rem;
      font-size: 0.7rem;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      transition: border-color 0.15s ease, color 0.15s ease;
      width: 100%;
      box-sizing: border-box;
    }

    .yeezy-btn-wa:hover {
      border-color: var(--text-bone);
    }

    .yeezy-info-toggle {
      background: transparent;
      border: none;
      color: var(--text-dim);
      font-size: 0.7rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      cursor: pointer;
      padding: 0.5rem 0;
      text-align: center;
      margin-top: 0.25rem;
      transition: color 0.15s ease;
    }

    .yeezy-info-toggle:hover {
      color: var(--text-bone);
    }

    .yeezy-info-content {
      border-top: 1px solid var(--border-subtle);
      padding-top: 0.85rem;
      margin-top: 0.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      text-align: left;
    }

    .info-line {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      font-size: 0.68rem;
      letter-spacing: 0.06em;
    }

    .info-k {
      color: var(--text-dim);
      font-weight: 500;
      flex-shrink: 0;
    }

    .info-v {
      color: var(--text-bone);
      text-align: right;
    }
  `]
})
export class DocoQuickViewComponent {
  readonly quickView = inject(QuickViewService);
  readonly cart = inject(CartService);
  private readonly soundFx = inject(SoundFxService);
  private readonly whatsapp = inject(WhatsAppService);

  readonly currentSlideIndex = signal(0);
  readonly isZoomed = signal(false);
  readonly infoExpanded = signal(false);
  readonly recentlyAdded = signal(false);
  readonly selectedSize = signal<string>('M');

  // Touch Swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private isBodyLocked = false;

  constructor() {
    // Reset slide, zoom, and info every time a product is opened and auto-pick first available size
    effect(() => {
      if (this.quickView.isOpen()) {
        this.currentSlideIndex.set(0);
        this.isZoomed.set(false);
        this.infoExpanded.set(false);
        this.lockBodyScroll();
      } else {
        this.unlockBodyScroll();
      }
    }, { allowSignalWrites: true });

    effect(() => {
      const avail = this.availableSizes();
      if (avail.length > 0 && !avail.includes(this.selectedSize())) {
        this.selectedSize.set(avail[0]);
      }
    }, { allowSignalWrites: true });
  }

  private lockBodyScroll(): void {
    if (this.isBodyLocked || typeof document === 'undefined') return;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    this.isBodyLocked = true;
  }

  private unlockBodyScroll(): void {
    if (!this.isBodyLocked || typeof document === 'undefined') return;
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    this.isBodyLocked = false;
  }

  readonly summary = computed<ProductSummary | null>(() => this.quickView.summary());
  readonly detail = computed<ProductDetail | null>(() => this.quickView.detail());

  readonly yeezyCode = computed(() => {
    const s = this.summary();
    if (!s) return 'DOCO-ARC';
    return s.sku.replace('DOCO-ARC-', 'DOCO-');
  });

  readonly itemTitle = computed(() => this.summary()?.title || '');
  readonly itemSize = computed(() => this.detail()?.sizeLabel ?? this.summary()?.sizeLabel ?? 'M');
  readonly itemStock = computed(() => this.detail()?.stock ?? this.summary()?.stock ?? 1);
  readonly parsedSizes = computed(() =>
    parseSizeOptions(this.itemSize(), this.itemStock())
  );
  readonly displaySizes = computed<string[]>(() => this.parsedSizes().allSizes);
  readonly availableSizes = computed<string[]>(() => this.parsedSizes().availableSizes);
  readonly isSoldOut = computed(() => this.itemStock() === 0 || this.availableSizes().length === 0);

  isSizeAvailable(sz: string): boolean {
    return this.availableSizes().includes(sz);
  }

  selectSize(sz: string): void {
    if (!this.isSizeAvailable(sz)) return;
    this.selectedSize.set(sz);
    this.soundFx.playClick();
  }
  readonly itemPriceFormatted = computed(() => {
    const price = this.detail()?.priceMxn ?? this.summary()?.priceMxn ?? 0;
    return price > 0 ? formatMxn(price) : 'PRECIO VÍA WHATSAPP';
  });
  readonly itemCondition = computed(() => {
    const d = this.detail();
    const s = this.summary();
    const grade = d?.conditionGrade || s?.conditionGrade || 'MINT_9_10';
    return formatCondition(grade);
  });
  readonly itemEra = computed(() => {
    const d = this.detail();
    const s = this.summary();
    const era = d?.styleEra || s?.styleEra || 'Y2K';
    return formatEra(era);
  });
  readonly itemMeasurements = computed(() => this.detail()?.measurements || '');

  readonly zoomOrigin = signal('50% 50%');

  // PURE GARMENT SLIDES: PRESERVE ADMIN DATA/HTTP URLS, USE TRANSPARENT CUTOUTS FOR ARCHIVE ASSETS
  readonly slideList = computed<{ url: string; type: string }[]>(() => {
    const d = this.detail();
    const s = this.summary();
    const slides: { url: string; type: string }[] = [];

    const isDirectUrl = (url: string) =>
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url.startsWith('http://') ||
      url.startsWith('https://');

    const normalizeBase = (url: string) =>
      isDirectUrl(url)
        ? url
        : url
            .replace('_cutout.webp', '')
            .replace('_mannequin_front.webp', '')
            .replace('_mannequin_back.webp', '')
            .replace('.webp', '');

    const toDisplayUrl = (url: string) =>
      isDirectUrl(url) || url.includes('_cutout.webp')
        ? url
        : `${normalizeBase(url)}_cutout.webp`;

    const images = d?.images || [];

    if (images.length > 0) {
      // 1. FRONT (Always first in LTR sequence)
      const prim = images[0];
      slides.push({ url: toDisplayUrl(prim.imageUrl), type: 'PRENDA // FRENTE' });

      // 2. BACK (If an explicit back view exists)
      const back = images.find((img) => img.altText?.toLowerCase().includes('espalda'));
      if (back && normalizeBase(back.imageUrl) !== normalizeBase(prim.imageUrl)) {
        slides.push({ url: toDisplayUrl(back.imageUrl), type: 'PRENDA // ESPALDA' });
      }

      // 3. DETAILS
      images.forEach((img, idx) => {
        const b = normalizeBase(img.imageUrl);
        if (slides.some((sl) => normalizeBase(sl.url) === b)) return;
        slides.push({
          url: toDisplayUrl(img.imageUrl),
          type: img.altText ? img.altText.toUpperCase() : `DETALLE 0${idx + 1}`
        });
      });
    } else {
      const prim = s?.primaryImageUrl;
      if (prim) {
        slides.push({
          url: toDisplayUrl(prim),
          type: 'PRENDA // FRENTE'
        });
      }
      const sec = s?.secondaryImageUrl;
      if (sec && normalizeBase(sec) !== (prim ? normalizeBase(prim) : '')) {
        slides.push({
          url: toDisplayUrl(sec),
          type: 'PRENDA // ESPALDA'
        });
      }
    }

    return slides.length
      ? slides
      : [{ url: '/assets/archive/img_5487_2_cutout.webp', type: 'PRENDA // FRENTE' }];
  });

  slideLabel(idx: number): string {
    const list = this.slideList();
    return list[idx]?.type || '';
  }

  slideShortLabel(slide: { url: string; type: string }, i: number): string {
    if (slide.type.includes('FRENTE')) return 'FRENTE';
    if (slide.type.includes('ESPALDA')) return 'ESPALDA';
    const detailSlides = this.slideList().filter(
      (s) => !s.type.includes('FRENTE') && !s.type.includes('ESPALDA')
    );
    if (detailSlides.length <= 1) {
      return 'DETALLE';
    }
    const detailIdx = detailSlides.findIndex((s) => s.url === slide.url) + 1;
    return `DETALLE 0${detailIdx}`;
  }

  handleViewportClick(): void {
    if (this.isZoomed()) {
      this.isZoomed.set(false);
      this.zoomOrigin.set('50% 50%');
      this.soundFx.playClick();
      return;
    }
    const total = this.slideList().length;
    if (total <= 1) return;
    const next = (this.currentSlideIndex() + 1) % total;
    this.goToSlide(next);
  }

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.quickView.isOpen()) {
      this.quickView.close();
    }
  }

  @HostListener('window:keydown.arrowleft')
  onArrowLeft(): void {
    if (this.quickView.isOpen()) {
      this.prevSlide();
    }
  }

  @HostListener('window:keydown.arrowright')
  onArrowRight(): void {
    if (this.quickView.isOpen()) {
      this.nextSlide();
    }
  }

  prevSlide(): void {
    if (this.currentSlideIndex() > 0) {
      this.currentSlideIndex.update((i) => i - 1);
      this.isZoomed.set(false);
      this.zoomOrigin.set('50% 50%');
      this.soundFx.playClick();
    }
  }

  nextSlide(): void {
    if (this.currentSlideIndex() < this.slideList().length - 1) {
      this.currentSlideIndex.update((i) => i + 1);
      this.isZoomed.set(false);
      this.zoomOrigin.set('50% 50%');
      this.soundFx.playClick();
    }
  }

  goToSlide(i: number): void {
    this.currentSlideIndex.set(i);
    this.isZoomed.set(false);
    this.zoomOrigin.set('50% 50%');
    this.soundFx.playClick();
  }

  toggleZoom(): void {
    this.soundFx.playClick();
    this.isZoomed.update((v) => {
      if (v) this.zoomOrigin.set('50% 50%');
      return !v;
    });
  }

  onMouseMove(e: MouseEvent): void {
    if (!this.isZoomed()) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    this.zoomOrigin.set(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  }

  onTouchStart(e: TouchEvent): void {
    if (e.touches.length === 1) {
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
    }
  }

  onTouchMove(e: TouchEvent): void {
    if (!this.isZoomed() || e.touches.length !== 1) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const touch = e.touches[0];
    const x = Math.max(0, Math.min(100, ((touch.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((touch.clientY - rect.top) / rect.height) * 100));
    this.zoomOrigin.set(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  }

  onTouchEnd(e: TouchEvent): void {
    if (this.isZoomed()) return;
    if (e.changedTouches.length === 1) {
      const deltaX = e.changedTouches[0].clientX - this.touchStartX;
      const deltaY = e.changedTouches[0].clientY - this.touchStartY;
      // If horizontal swipe is dominant and exceeds threshold
      if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
        if (deltaX < 0) {
          this.nextSlide();
        } else {
          this.prevSlide();
        }
      }
    }
  }

  onImgError(e: Event): void {
    const el = e.target as HTMLImageElement;
    if (el && el.src.includes('_cutout.webp')) {
      el.src = el.src.replace('_cutout.webp', '.webp');
    }
  }

  toggleInformation(): void {
    this.soundFx.playClick();
    this.infoExpanded.update((v) => !v);
  }

  addToBag(): void {
    const sum = this.summary();
    if (!sum || this.isSoldOut()) return;
    const chosenSize = this.selectedSize();
    const pricedSummary: ProductSummary = {
      ...sum,
      sizeLabel: chosenSize,
      priceMxn: this.detail()?.priceMxn ?? sum.priceMxn,
      stock: this.itemStock()
    };
    this.cart.addItem(pricedSummary);
    this.recentlyAdded.set(true);
    this.soundFx.playChime();
    setTimeout(() => this.recentlyAdded.set(false), 2000);
  }

  orderWhatsApp(): void {
    const sum = this.summary();
    if (!sum || this.isSoldOut()) return;
    const price = this.detail()?.priceMxn ?? sum.priceMxn;
    const url = this.whatsapp.generatePieceInquiryUrl(sum.title, sum.sku, this.selectedSize(), price);
    this.soundFx.playClick();
    this.whatsapp.openUrl(url);
  }

  openBag(): void {
    this.soundFx.playClick();
    this.quickView.close();
    this.cart.openDrawer();
  }
}
