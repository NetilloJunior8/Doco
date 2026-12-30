import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/services/theme.service';
import { DocoCartDrawerComponent } from './shared/components/doco-cart-drawer.component';
import { DocoNavbarComponent } from './shared/components/doco-navbar.component';
import { DocoQuickViewComponent } from './shared/components/doco-quick-view.component';

@Component({
  selector: 'doco-root',
  standalone: true,
  imports: [
    RouterOutlet,
    DocoNavbarComponent,
    DocoCartDrawerComponent,
    DocoQuickViewComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- FIXED GPU-ACCELERATED BACKGROUND LAYER (VOLUMETRIC SMOKE / STUDIO / CUSTOM GIF / IMAGE) -->
    @if (theme.theme() === 'vapor' || theme.theme() === 'studio' || (theme.theme() === 'custom' && theme.hasCustomBackground())) {
      <div class="doco-bg-layer" [attr.data-mode]="theme.theme()" aria-hidden="true">
        @if (theme.theme() === 'vapor') {
          <div class="doco-bg-vapor">
            <div class="vapor-layer vapor-layer--a"></div>
            <div class="vapor-layer vapor-layer--b"></div>
          </div>
        } @else if (theme.theme() === 'studio') {
          <div class="doco-bg-studio">
            <div class="studio-layer studio-layer--a"></div>
            <div class="studio-layer studio-layer--b"></div>
          </div>
        } @else if (theme.theme() === 'custom' && theme.hasCustomBackground()) {
          <img
            [src]="theme.siteBackground().customUrl"
            alt=""
            class="doco-bg-media"
            decoding="async"
          />
          <div
            class="doco-bg-scrim"
            [class.is-light]="theme.siteBackground().customContrast === 'light'"
            [style.opacity]="theme.siteBackground().overlayOpacity"
          ></div>
        }
      </div>
    }

    <doco-navbar />
    <main class="main-stage">
      <router-outlet />
    </main>
    <doco-cart-drawer />
    <doco-quick-view />
  `,
  styles: [`
    :host {
      position: relative;
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
      width: 100%;
      background: var(--bg-void);
      color: var(--text-bone);
    }

    :host-context([data-bg-mode='vapor']),
    :host-context([data-bg-mode='studio']),
    :host-context([data-bg-mode='custom']) {
      background: transparent;
    }

    .doco-bg-layer {
      position: fixed;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      pointer-events: none;
      transform: translateZ(0);
      backface-visibility: hidden;
    }

    /* DRAMATIC 2-LAYER VOLUMETRIC SMOKE (GPU-ONLY 60FPS) */
    .doco-bg-vapor {
      position: absolute;
      inset: 0;
      background: linear-gradient(160deg, #07080d 0%, #141722 52%, #08090e 100%);
      overflow: hidden;
    }

    .vapor-layer {
      position: absolute;
      inset: -25%;
      will-change: transform;
      transform: translate3d(0, 0, 0);
    }

    .vapor-layer--a {
      background:
        radial-gradient(46% 40% at 24% 28%, rgba(226, 232, 245, 0.42) 0%, rgba(160, 170, 192, 0.18) 45%, transparent 72%),
        radial-gradient(50% 44% at 78% 72%, rgba(205, 214, 232, 0.36) 0%, rgba(130, 140, 165, 0.15) 48%, transparent 72%),
        radial-gradient(42% 36% at 62% 24%, rgba(255, 255, 255, 0.24) 0%, transparent 65%);
      filter: blur(36px);
      animation: docoVaporDriftA 11s ease-in-out infinite alternate;
    }

    .vapor-layer--b {
      background:
        radial-gradient(52% 34% at 72% 36%, rgba(195, 204, 224, 0.34) 0%, transparent 68%),
        radial-gradient(48% 38% at 28% 76%, rgba(235, 240, 252, 0.28) 0%, transparent 66%);
      filter: blur(44px);
      animation: docoVaporDriftB 15s ease-in-out infinite alternate;
    }

    @keyframes docoVaporDriftA {
      0% {
        transform: translate3d(-6%, -4%, 0) scale(1);
      }
      50% {
        transform: translate3d(5%, 3%, 0) scale(1.08);
      }
      100% {
        transform: translate3d(2%, -5%, 0) scale(1.03);
      }
    }

    @keyframes docoVaporDriftB {
      0% {
        transform: translate3d(6%, 4%, 0) scale(1.04);
      }
      50% {
        transform: translate3d(-5%, -2%, 0) scale(0.98);
      }
      100% {
        transform: translate3d(-3%, 5%, 0) scale(1.07);
      }
    }

    /* EDITORIAL LIGHT STUDIO HAZE (CLEARLY DISTINCT FROM FLAT WHITE) */
    .doco-bg-studio {
      position: absolute;
      inset: 0;
      background: linear-gradient(155deg, #e6e8ee 0%, #d8dce6 52%, #eceef3 100%);
      overflow: hidden;
    }

    .studio-layer {
      position: absolute;
      inset: -25%;
      will-change: transform;
      transform: translate3d(0, 0, 0);
    }

    .studio-layer--a {
      background:
        radial-gradient(48% 42% at 22% 20%, rgba(255, 255, 255, 0.96) 0%, transparent 68%),
        radial-gradient(50% 44% at 78% 76%, rgba(125, 134, 152, 0.34) 0%, transparent 70%);
      filter: blur(34px);
      animation: docoVaporDriftA 13s ease-in-out infinite alternate;
    }

    .studio-layer--b {
      background:
        radial-gradient(46% 38% at 74% 24%, rgba(145, 154, 174, 0.28) 0%, transparent 66%),
        radial-gradient(44% 38% at 26% 78%, rgba(255, 255, 255, 0.88) 0%, transparent 68%);
      filter: blur(42px);
      animation: docoVaporDriftB 17s ease-in-out infinite alternate;
    }

    @media (prefers-reduced-motion: reduce) {
      .vapor-layer,
      .studio-layer {
        animation: none;
      }
    }

    .doco-bg-media {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }

    .doco-bg-scrim {
      position: absolute;
      inset: 0;
      background: #000000;
    }

    .doco-bg-scrim.is-light {
      background: #ffffff;
    }

    .main-stage {
      position: relative;
      z-index: 1;
      flex: 1;
      width: 100%;
      padding-top: 48px;
      display: flex;
      flex-direction: column;
    }
  `]
})
export class AppComponent {
  readonly theme = inject(ThemeService);
}
