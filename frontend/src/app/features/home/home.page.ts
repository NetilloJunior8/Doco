import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '../../core/models/catalog.models';
import { ArchiveViewService } from '../../core/services/archive-view.service';
import { AuthService } from '../../core/services/auth.service';
import {
  toProductSummary
} from '../../core/services/catalog.fallback.data';
import { CustomCatalogService } from '../../core/services/custom-catalog.service';
import { SoundFxService } from '../../core/services/sound-fx.service';
import { ThemeService } from '../../core/services/theme.service';
import { WhatsAppService } from '../../core/services/whatsapp.service';
import { DocoProductCardComponent, toGridThumbUrl } from '../../shared/components/doco-product-card.component';

interface GridEntry {
  key: string;
  product: ProductSummary;
  clusterKey: string | null;
  clusterLabel: string | null;
  clusterCount: number;
  clusterExpanded: boolean;
  isClusterVariant: boolean;
}

@Component({
  selector: 'doco-home-page',
  standalone: true,
  imports: [RouterLink, DocoProductCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- CINEMATIC INTRO PORTAL (CLICK ON DOCO LOGO TO ENTER) -->
    @if (archiveView.isIntroOpen()) {
      <div
        class="yeezy-intro"
        [class.is-rippling]="rippleActive()"
        [class.is-leaving]="introLeaving()"
        [class.has-intro-media]="theme.hasCustomBackground()"
        [class.intro-force-dark]="theme.hasCustomBackground() && theme.siteBackground().customContrast === 'dark'"
        [class.intro-force-light]="theme.hasCustomBackground() && theme.siteBackground().customContrast === 'light'"
        role="dialog"
        aria-label="Portada de introducción Thedocoo"
      >
        @if (theme.hasCustomBackground()) {
          <img [src]="theme.siteBackground().customUrl" alt="" class="intro-bg-media" decoding="async" />
          <div class="intro-bg-scrim" [class.is-light]="theme.siteBackground().customContrast === 'light'" [style.opacity]="theme.siteBackground().overlayOpacity"></div>
        }
        <div class="intro-box">
          <!-- User clicks directly on the logo to enter (pure logo liquid water shimmer & blink) -->
          <div
            class="intro-logo-trigger"
            [class.is-rippling]="rippleActive()"
            (click)="enterArchive($event)"
            (keydown.enter)="enterArchive($event)"
            (keydown.space)="enterArchive($event)"
            role="button"
            tabindex="0"
            aria-label="Presiona el logo de Thedocoo para ingresar al catálogo"
            title="Presiona el logo para ingresar"
          >
            @if (rippleActive()) {
              <svg class="water-filter-svg" aria-hidden="true">
                <defs>
                  <filter id="doco-water-ripple" x="-15%" y="-15%" width="130%" height="130%">
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.025 0.065"
                      numOctaves="2"
                      seed="3"
                      result="noise"
                    >
                      <animate
                        attributeName="baseFrequency"
                        values="0.015 0.04;0.045 0.11;0.02 0.05"
                        dur="0.44s"
                        fill="freeze"
                      />
                    </feTurbulence>
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="noise"
                      scale="0"
                      xChannelSelector="R"
                      yChannelSelector="G"
                    >
                      <animate
                        attributeName="scale"
                        values="0;22;10;16;0"
                        dur="0.44s"
                        fill="freeze"
                      />
                    </feDisplacementMap>
                  </filter>
                </defs>
              </svg>
              <span class="logo-water-glint" aria-hidden="true"></span>
            }

            <img
              src="/assets/brand/doco-logo-light.png"
              alt="Thedocoo"
              class="intro-logo-img intro-logo-img--for-dark"
              decoding="sync"
              fetchpriority="high"
              draggable="false"
            />
            <img
              src="/assets/brand/doco-logo-dark.png"
              alt="Thedocoo"
              class="intro-logo-img intro-logo-img--for-light"
              decoding="sync"
              fetchpriority="high"
              draggable="false"
            />
          </div>

          <div class="intro-tagline font-mono">
            <span>DECADES OF COOL</span>
          </div>

          <div class="intro-hint font-mono">
            <span>PRESIONA EL LOGO PARA INGRESAR</span>
          </div>
        </div>
      </div>
    }

    <!-- MAIN YEEZY ARCHIVE STAGE (DEFERRED UNTIL ENTERING SO INTRO NEVER FLASHES) -->
    @if (!archiveView.isIntroOpen() || introLeaving()) {
    <main class="yeezy-stage">
      <!-- 6-COLUMN GRID (EXACT YEEZY REFERENCE: BD-10, WJ-02...) -->
      <section
        class="yeezy-grid"
        [class.is-zoomed]="archiveView.isZoomedGrid()"
        [class.is-filtered]="archiveView.selectedCategory() || archiveView.selectedBrand()"
      >
        @for (entry of displayGridItems(); track entry.key; let i = $index) {
          <doco-product-card
            [product]="entry.product"
            [priority]="i < 8"
            [clusterLabel]="entry.clusterLabel"
            [clusterCount]="entry.clusterCount"
            [clusterExpanded]="entry.clusterExpanded"
            [isClusterVariant]="entry.isClusterVariant"
            (clusterToggle)="entry.clusterKey ? toggleAccessoryGroup(entry.clusterKey) : null"
          />
        }
      </section>

      <!-- EMPTY STATE IF SEARCH YIELDS 0 RESULTS -->
      @if (filteredProducts().length === 0) {
        <div class="yeezy-empty font-mono">
          <p class="empty-code">[ ∅ ]</p>
          <p class="empty-text">NO HAY PIEZAS DISPONIBLES CON ESTE FILTRO</p>
          <button type="button" class="empty-btn" (click)="resetFilters()">
            [ REINICIAR FILTROS ]
          </button>
        </div>
      }

      <!-- FOOTER LINKS (EXACT YEEZY REFERENCE: CUSTOMER CARE, TERMS, PRIVACY...) -->
      <footer class="yeezy-footer font-mono">
        <div class="footer-links">
          <button type="button" class="foot-link" (click)="openCustomerCare()">CUSTOMER CARE</button>
          <a href="https://www.instagram.com/thedocoo/" target="_blank" rel="noopener noreferrer" class="foot-link">INSTAGRAM</a>
          <button type="button" class="foot-link" (click)="openWhatsApp()">WHATSAPP</button>
          <button type="button" class="foot-link" (click)="openTerms()">TERMS</button>
          <button type="button" class="foot-link" (click)="openPrivacy()">PRIVACY</button>
          <a [routerLink]="auth.isAdmin() ? '/admin' : '/auth'" class="foot-link">ADMIN</a>
          <span class="foot-static">CULIACÁN, SINALOA</span>
        </div>
      </footer>
    </main>
    }

    <!-- CUSTOMER CARE MODAL -->
    @if (modalOpen() === 'care') {
      <div class="info-modal-backdrop" (click)="closeModal()">
        <div class="info-modal-dialog font-mono" role="dialog" aria-modal="true" aria-label="Customer Care Thedocoo">
          <div class="modal-head">
            <span class="modal-tag">// CUSTOMER CARE</span>
            <button type="button" class="modal-close" (click)="closeModal()">[X]</button>
          </div>
          <div class="modal-body">
            <h2 class="modal-title font-mono">CUIDADO & ATENCIÓN DE PIEZAS</h2>
            <p class="modal-p">
              Todas las prendas de Thedocoo son piezas originales vintage y de archivo 1-of-1. Cada pieza ha sido inspeccionada físicamente y acondicionada antes de entrar al catálogo.
            </p>
            <div class="modal-specs-list">
              <div class="spec-row">
                <strong>LAVADO:</strong>
                <span>Lavar siempre con agua fría (máx. 30°C) del revés para preservar serigrafías y bordados.</span>
              </div>
              <div class="spec-row">
                <strong>SECADO:</strong>
                <span>Secado al aire libre a la sombra. No utilizar secadora automática en prendas vintage.</span>
              </div>
              <div class="spec-row">
                <strong>PLANCHAR:</strong>
                <span>Planchar a temperatura baja del revés o con paño de protección sobre los gráficos.</span>
              </div>
              <div class="spec-row">
                <strong>ASESORÍA EN TALLAS:</strong>
                <span>Medidas exactas en centímetros disponibles vía WhatsApp para confirmar tu fit antes de apartar.</span>
              </div>
            </div>
            <button type="button" class="modal-btn font-mono" (click)="openWhatsApp()">
              <span>CONSULTAR POR WHATSAPP (+52 667 127 8576)</span>
              <span>↗</span>
            </button>
          </div>
        </div>
      </div>
    }

    <!-- TERMS MODAL -->
    @if (modalOpen() === 'terms') {
      <div class="info-modal-backdrop" (click)="closeModal()">
        <div class="info-modal-dialog font-mono" role="dialog" aria-modal="true" aria-label="Términos Thedocoo">
          <div class="modal-head">
            <span class="modal-tag">// TERMS & CONDITIONS</span>
            <button type="button" class="modal-close" (click)="closeModal()">[X]</button>
          </div>
          <div class="modal-body">
            <h2 class="modal-title font-mono">TÉRMINOS DEL ARCHIVO</h2>
            <div class="modal-specs-list">
              <div class="spec-row">
                <strong>1. PIEZAS 1-OF-1:</strong>
                <span>Cada artículo publicado en Thedocoo es una pieza vintage única física en existencia. No hay reposiciones una vez agotada.</span>
              </div>
              <div class="spec-row">
                <strong>2. ENTREGAS LOCALES:</strong>
                <span>Entregas personales inmediatas en puntos céntricos de Culiacán, Sinaloa (Fórum, Tres Ríos, La Primavera, Isla Musala).</span>
              </div>
              <div class="spec-row">
                <strong>3. APARTADOS:</strong>
                <span>Se puede apartar cualquier prenda con un anticipo del 30% mediante transferencia SPEI directa o depósito OXXO.</span>
              </div>
              <div class="spec-row">
                <strong>4. FORMAS DE PAGO:</strong>
                <span>Aceptamos efectivo al entregar en mano en Culiacán, transferencia bancaria SPEI directa y depósito en tiendas OXXO.</span>
              </div>
            </div>
            <button type="button" class="modal-btn font-mono" (click)="closeModal()">
              [ ENTENDIDO ]
            </button>
          </div>
        </div>
      </div>
    }

    <!-- PRIVACY MODAL -->
    @if (modalOpen() === 'privacy') {
      <div class="info-modal-backdrop" (click)="closeModal()">
        <div class="info-modal-dialog font-mono" role="dialog" aria-modal="true" aria-label="Privacidad Thedocoo">
          <div class="modal-head">
            <span class="modal-tag">// PRIVACY POLICY</span>
            <button type="button" class="modal-close" (click)="closeModal()">[X]</button>
          </div>
          <div class="modal-body">
            <h2 class="modal-title font-mono">POLÍTICA DE PRIVACIDAD</h2>
            <p class="modal-p">
              Thedocoo protege la privacidad de sus clientes y compradores. La información proporcionada (nombre, número de WhatsApp y dirección de entrega en Culiacán) se utiliza única y exclusivamente para coordinar la entrega y apartado de las prendas solicitadas.
            </p>
            <p class="modal-p">
              No compartimos, vendemos ni transferimos ningún dato personal a terceros. La plataforma opera bajo navegación cifrada de punta a punta.
            </p>
            <button type="button" class="modal-btn font-mono" (click)="closeModal()">
              [ CERRAR ]
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    /* YEEZY CINEMATIC INTRO */
    .yeezy-intro {
      position: fixed;
      inset: 0;
      z-index: 100000;
      background: var(--bg-void);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100vw;
      height: 100dvh;
      overflow: hidden;
      box-sizing: border-box;
      padding: 1.5rem;
      user-select: none;
      touch-action: none;
    }

    :host-context([data-bg-mode='vapor']) .yeezy-intro {
      background: rgba(9, 10, 15, 0.22);
    }

    :host-context([data-bg-mode='studio']) .yeezy-intro {
      background: rgba(240, 242, 246, 0.22);
    }

    .yeezy-intro.has-intro-media { background: #050507; }
    .yeezy-intro.has-intro-media.intro-force-light { background: #f4f4f6; }
    .intro-bg-media { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; z-index: 0; }
    .intro-bg-scrim { position: absolute; inset: 0; background: #000; pointer-events: none; z-index: 1; }
    .intro-bg-scrim.is-light { background: #fff; }
    .intro-force-dark .intro-logo-img--for-dark, .intro-force-light .intro-logo-img--for-light { display: block !important; }
    .intro-force-dark .intro-logo-img--for-light, .intro-force-light .intro-logo-img--for-dark { display: none !important; }
    .intro-force-dark .intro-tagline, .intro-force-dark .intro-hint { color: #fff; }
    .intro-force-light .intro-tagline, .intro-force-light .intro-hint { color: #000; }

    .yeezy-intro.is-leaving {
      animation: introFadeOut 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    @keyframes introFadeOut {
      from {
        opacity: 1;
        transform: scale(1);
      }
      to {
        opacity: 0;
        transform: scale(1.03);
        pointer-events: none;
      }
    }

    /* PURE LOGO LIQUID WATER SHIMMER & BLINK (ONLY ON THE LOGO ITSELF) */
    .water-filter-svg {
      position: absolute;
      width: 0;
      height: 0;
      pointer-events: none;
    }

    .logo-water-glint {
      position: absolute;
      inset: 12%;
      border-radius: 50%;
      pointer-events: none;
      z-index: 3;
      background: radial-gradient(
        ellipse at center,
        rgba(255, 255, 255, 0.28) 0%,
        rgba(255, 255, 255, 0.08) 42%,
        rgba(255, 255, 255, 0) 72%
      );
      opacity: 0;
      animation: logoWaterGlint 0.44s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    :host-context([data-theme='light']) .logo-water-glint {
      background: radial-gradient(
        ellipse at center,
        rgba(0, 0, 0, 0.16) 0%,
        rgba(0, 0, 0, 0.05) 42%,
        rgba(0, 0, 0, 0) 72%
      );
    }

    @keyframes logoWaterGlint {
      0% {
        transform: scale(0.65);
        opacity: 0;
      }
      28% {
        transform: scale(1.08);
        opacity: 0.95;
      }
      60% {
        transform: scale(0.96);
        opacity: 0.45;
      }
      100% {
        transform: scale(1.35);
        opacity: 0;
      }
    }

    .intro-box {
      position: relative;
      z-index: 5;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1.5rem;
      text-align: center;
      max-width: 520px;
      margin: auto;
    }

    /* CLICKABLE LOGO TRIGGER (AS REQUESTED) */
    .intro-logo-trigger {
      position: relative;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.18s ease, opacity 0.16s ease;
      padding: 1.25rem;
      -webkit-tap-highlight-color: transparent;
    }

    .intro-logo-trigger:hover {
      transform: scale(1.03);
      opacity: 0.92;
    }

    .intro-logo-trigger.is-rippling .intro-logo-img {
      filter: url(#doco-water-ripple);
      animation: logoWaterBlink 0.44s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    @keyframes logoWaterBlink {
      0% {
        transform: scale(1, 1);
        opacity: 1;
      }
      16% {
        transform: scale(0.93, 0.97);
        opacity: 0.38;
      }
      34% {
        transform: scale(1.05, 0.95);
        opacity: 1;
      }
      54% {
        transform: scale(0.97, 1.03);
        opacity: 0.52;
      }
      76% {
        transform: scale(1.02, 0.99);
        opacity: 0.96;
      }
      100% {
        transform: scale(1.04, 1.04);
        opacity: 0.85;
      }
    }

    .yeezy-intro.is-rippling .intro-tagline,
    .yeezy-intro.is-rippling .intro-hint {
      opacity: 0;
      transition: opacity 0.18s ease;
    }

    .intro-logo-img {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 240px;
      height: auto;
      object-fit: contain;
      display: block;
    }

    .intro-logo-img--for-light {
      display: none;
    }

    :host-context([data-theme='light']) .intro-logo-img--for-dark {
      display: none;
    }

    :host-context([data-theme='light']) .intro-logo-img--for-light {
      display: block;
    }

    @media (max-width: 600px) {
      .intro-logo-img {
        max-width: 180px;
      }
    }

    .intro-tagline {
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.28em;
      color: var(--text-bone);
      text-transform: uppercase;
    }

    .intro-hint {
      font-size: 0.68rem;
      letter-spacing: 0.16em;
      color: var(--text-dim);
      text-transform: uppercase;
      animation: pulseHint 2.4s infinite ease-in-out;
    }

    @keyframes pulseHint {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 0.95; }
    }

    /* MAIN STAGE */
    .yeezy-stage {
      width: 100%;
      max-width: 100vw;
      overflow-x: hidden;
      min-height: calc(100dvh - 48px);
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      padding: 1.5rem clamp(1rem, 3.5vw, 3.5rem) calc(2rem + env(safe-area-inset-bottom, 0px));
    }

    /* EXACT YEEZY ARCHIVE GRID (COMPACT NORMAL VIEW) */
    .yeezy-grid {
      display: grid;
      width: 100%;
      min-width: 0;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: clamp(1.25rem, 2.5vw, 2.5rem) clamp(0.75rem, 1.8vw, 2rem);
      box-sizing: border-box;
      margin-bottom: 5rem;
      contain: layout style;
    }

    @media (max-width: 1280px) {
      .yeezy-grid {
        grid-template-columns: repeat(5, minmax(0, 1fr));
      }
    }

    @media (max-width: 900px) {
      .yeezy-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 1.4rem 0.75rem;
      }
    }

    @media (max-width: 640px) {
      .yeezy-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 1.25rem 0.5rem;
      }
    }

    /* ZOOMED GRID (2X-3X LARGER GARMENT SHOWCASE AT EVERY SCREEN SIZE) */
    .yeezy-grid.is-zoomed {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(2rem, 4vw, 4rem) clamp(1.25rem, 2.5vw, 3rem);
    }

    @media (max-width: 1280px) {
      .yeezy-grid.is-zoomed {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 2rem 1.25rem;
      }
    }

    @media (max-width: 640px) {
      .yeezy-grid.is-zoomed {
        grid-template-columns: minmax(0, 1fr);
        gap: 2rem 0;
        padding: 0 0.5rem;
      }
    }

    /* EMPTY STATE */
    .yeezy-empty {
      padding: 6rem 1rem;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1rem;
    }

    .empty-code {
      font-size: 1.5rem;
      color: var(--text-dim);
      margin: 0;
    }

    .empty-text {
      font-size: 0.78rem;
      letter-spacing: 0.08em;
      color: var(--text-muted);
      margin: 0;
    }

    .empty-btn {
      background: transparent;
      border: 1px solid var(--border-strong);
      color: var(--text-bone);
      padding: 0.5rem 1rem;
      cursor: pointer;
      font-size: 0.72rem;
    }

    /* FOOTER (EXACT YEEZY REFERENCE: CUSTOMER CARE, TERMS, PRIVACY) */
    .yeezy-footer {
      margin-top: auto;
      padding: 3rem 0 2rem;
      display: flex;
      justify-content: center;
      align-items: center;
      width: 100%;
      box-sizing: border-box;
    }

    .footer-links {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: clamp(1rem, 2.5vw, 2.75rem);
      font-size: 0.72rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--text-muted);
    }

    .foot-link {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 0;
      font: inherit;
      letter-spacing: inherit;
      transition: color 0.15s ease;
      text-decoration: none;
    }

    .foot-link:hover {
      color: var(--text-bone);
    }

    .foot-static {
      color: var(--text-dim);
    }

    /* INFO MODALS */
    .info-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: rgba(0, 0, 0, 0.82);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.25rem;
      box-sizing: border-box;
    }

    [data-theme='light'] .info-modal-backdrop {
      background: rgba(255, 255, 255, 0.88);
    }

    .info-modal-dialog {
      background: var(--bg-void);
      border: 1px solid var(--border-strong);
      width: 100%;
      max-width: 580px;
      padding: 1.75rem;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      animation: modalPop 0.16s ease-out;
    }

    @keyframes modalPop {
      from {
        opacity: 0;
        transform: scale(0.97);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }

    .modal-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 0.5rem;
      font-size: 0.75rem;
      letter-spacing: 0.08em;
    }

    .modal-tag {
      color: var(--text-muted);
    }

    .modal-close {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 0.8rem;
    }

    .modal-close:hover {
      color: var(--text-bone);
    }

    .modal-body {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .modal-title {
      font-size: 1.15rem;
      letter-spacing: 0.04em;
      margin: 0;
      color: var(--text-bone);
    }

    .modal-p {
      font-size: 0.78rem;
      line-height: 1.5;
      color: var(--text-secondary);
      margin: 0;
    }

    .modal-specs-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      padding: 1rem;
      font-size: 0.74rem;
    }

    .spec-row {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .spec-row strong {
      color: var(--text-bone);
      letter-spacing: 0.06em;
    }

    .spec-row span {
      color: var(--text-muted);
      line-height: 1.4;
    }

    .modal-btn {
      background: var(--text-bone);
      color: var(--bg-void);
      border: 1px solid var(--text-bone);
      padding: 0.85rem 1rem;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  `]
})
export class HomePageComponent implements OnInit {
  readonly archiveView = inject(ArchiveViewService);
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly customCatalog = inject(CustomCatalogService);
  private readonly soundFx = inject(SoundFxService);
  private readonly whatsapp = inject(WhatsAppService);

  readonly introLeaving = signal(false);
  readonly rippleActive = signal(false);
  readonly rippleX = signal(0);
  readonly rippleY = signal(0);
  readonly modalOpen = signal<'care' | 'terms' | 'privacy' | null>(null);
  readonly expandedAccessoryGroups = signal<Record<string, boolean>>({});

  ngOnInit(): void {
    // Warm top 8 grid thumbnails silently while user sees intro logo for instant reveal
    if (typeof window !== 'undefined' && this.archiveView.isIntroOpen()) {
      window.setTimeout(() => {
        const top = this.allSummaries().slice(0, 8);
        for (const item of top) {
          const thumb = toGridThumbUrl(item.primaryImageUrl);
          if (thumb) {
            const img = new Image();
            img.decoding = 'async';
            img.src = thumb;
          }
        }
      }, 180);
    }
  }

  readonly allSummaries = computed(() =>
    this.customCatalog.allEffectiveProducts().map(toProductSummary)
  );

  readonly filteredProducts = computed(() => {
    let list = this.allSummaries();
    const cat = this.archiveView.selectedCategory();
    const brand = this.archiveView.selectedBrand();
    const rawQ = this.archiveView.searchQuery().trim();

    if (cat) {
      list = list.filter((p) => p.categorySlug.toLowerCase() === cat.toLowerCase());
    }
    if (brand) {
      list = list.filter((p) => p.brandSlug.toLowerCase() === brand.toLowerCase());
    }
    if (rawQ) {
      const norm = (s: string) =>
        s
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
      const q = norm(rawQ);
      const qCompact = q.replace(/[-\s]/g, '');

      list = list.filter((p) => {
        const title = norm(p.title);
        const sku = norm(p.sku);
        const skuCompact = sku.replace(/[-\s]/g, '');
        const brandName = norm(p.brandName);
        const catName = norm(p.categoryName);
        const era = norm(p.styleEra);
        const size = norm(p.sizeLabel);
        const group = norm(p.accessoryGroup || '');
        return (
          title.includes(q) ||
          sku.includes(q) ||
          skuCompact.includes(qCompact) ||
          brandName.includes(q) ||
          catName.includes(q) ||
          era.includes(q) ||
          group.includes(q) ||
          size.includes(q)
        );
      });
    }
    return list;
  });

  /**
   * Unified Yeezy archive grid: garments and accessories remain in ONE grid,
   * while accessories sharing the same group (e.g. Cinturones, Gorras, Discos CD)
   * collapse under their first cover piece and expand inline like YZY variants.
   */
  readonly displayGridItems = computed<GridEntry[]>(() => {
    const items = this.filteredProducts();
    const hasDirectSearch =
      !!this.archiveView.searchQuery().trim() || !!this.archiveView.selectedBrand();

    if (hasDirectSearch) {
      return items.map((product) => ({
        key: `${product.sku}-${product.id}`,
        product,
        clusterKey: null,
        clusterLabel: null,
        clusterCount: 0,
        clusterExpanded: false,
        isClusterVariant: false
      }));
    }

    const normKey = (raw: string) =>
      raw
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

    const groups = new Map<string, ProductSummary[]>();
    for (const p of items) {
      if (p.itemKind === 'accessory' && p.accessoryGroup?.trim()) {
        const k = normKey(p.accessoryGroup);
        const arr = groups.get(k) || [];
        arr.push(p);
        groups.set(k, arr);
      }
    }

    const expanded = this.expandedAccessoryGroups();
    const renderedGroups = new Set<string>();
    const out: GridEntry[] = [];

    for (const p of items) {
      if (p.itemKind === 'accessory' && p.accessoryGroup?.trim()) {
        const k = normKey(p.accessoryGroup);
        if (renderedGroups.has(k)) continue;
        renderedGroups.add(k);

        const groupItems = groups.get(k) || [p];
        const isExpanded = !!expanded[k];
        const label = p.accessoryGroup.trim().toUpperCase();

        out.push({
          key: `cover-${k}-${groupItems[0].sku}`,
          product: groupItems[0],
          clusterKey: groupItems.length > 1 ? k : null,
          clusterLabel: groupItems.length > 1 ? label : null,
          clusterCount: groupItems.length,
          clusterExpanded: isExpanded,
          isClusterVariant: false
        });

        if (isExpanded && groupItems.length > 1) {
          for (let idx = 1; idx < groupItems.length; idx++) {
            const sib = groupItems[idx];
            out.push({
              key: `variant-${k}-${sib.sku}-${sib.id}`,
              product: sib,
              clusterKey: k,
              clusterLabel: null,
              clusterCount: 0,
              clusterExpanded: false,
              isClusterVariant: true
            });
          }
        }
        continue;
      }

      out.push({
        key: `${p.sku}-${p.id}`,
        product: p,
        clusterKey: null,
        clusterLabel: null,
        clusterCount: 0,
        clusterExpanded: false,
        isClusterVariant: false
      });
    }

    return out;
  });

  toggleAccessoryGroup(groupKey: string): void {
    this.expandedAccessoryGroups.update((curr) => ({
      ...curr,
      [groupKey]: !curr[groupKey]
    }));
  }

  enterArchive(event?: Event): void {
    if (this.rippleActive() || this.introLeaving()) return;

    // Anchor water droplet origin to exact touch/click coordinates (or screen center on keyboard)
    const mouseEvt = event as MouseEvent | undefined;
    if (mouseEvt && typeof mouseEvt.clientX === 'number' && (mouseEvt.clientX > 0 || mouseEvt.clientY > 0)) {
      this.rippleX.set(mouseEvt.clientX);
      this.rippleY.set(mouseEvt.clientY);
    } else if (typeof window !== 'undefined') {
      this.rippleX.set(window.innerWidth / 2);
      this.rippleY.set(window.innerHeight / 2);
    }

    this.soundFx.playVault();
    this.rippleActive.set(true);

    setTimeout(() => {
      this.introLeaving.set(true);
    }, 260);

    setTimeout(() => {
      this.archiveView.closeIntro();
      this.introLeaving.set(false);
      this.rippleActive.set(false);
    }, 480);
  }

  resetFilters(): void {
    this.soundFx.playClick();
    this.archiveView.resetFilters();
  }

  openCustomerCare(): void {
    this.soundFx.playClick();
    this.modalOpen.set('care');
  }

  openTerms(): void {
    this.soundFx.playClick();
    this.modalOpen.set('terms');
  }

  openPrivacy(): void {
    this.soundFx.playClick();
    this.modalOpen.set('privacy');
  }

  closeModal(): void {
    this.modalOpen.set(null);
  }

  @HostListener('window:keydown.escape')
  onEscapeModal(): void {
    if (this.modalOpen()) {
      this.closeModal();
    }
  }

  openWhatsApp(): void {
    this.whatsapp.openUrl(this.whatsapp.generateGeneralInquiryUrl());
  }
}
