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
    <!-- FIXED GPU-ACCELERATED BACKGROUND LAYER (ANIMATED PRESETS / CUSTOM GIF / IMAGE) -->
    @if (theme.theme() === 'vapor' || theme.theme() === 'studio' || (theme.theme() === 'custom' && theme.hasCustomBackground())) {
      <div class="doco-bg-layer" [attr.data-mode]="theme.theme()" aria-hidden="true">
        @if (theme.theme() === 'vapor') {
          <div class="doco-bg-vapor"></div>
        } @else if (theme.theme() === 'studio') {
          <div class="doco-bg-studio"></div>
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
    }

    .doco-bg-vapor {
      position: absolute;
      inset: -12%;
      background:
        radial-gradient(50% 45% at 22% 28%, rgba(120, 120, 130, 0.24) 0%, transparent 72%),
        radial-gradient(55% 50% at 78% 72%, rgba(90, 90, 100, 0.22) 0%, transparent 70%),
        radial-gradient(45% 40% at 62% 22%, rgba(255, 255, 255, 0.08) 0%, transparent 65%),
        linear-gradient(160deg, #050507 0%, #101015 52%, #040406 100%);
      animation: docoVaporDrift 18s ease-in-out infinite alternate;
      will-change: transform;
    }

    .doco-bg-studio {
      position: absolute;
      inset: -12%;
      background:
        radial-gradient(52% 46% at 24% 20%, rgba(255, 255, 255, 0.95) 0%, transparent 70%),
        radial-gradient(55% 50% at 80% 78%, rgba(185, 185, 194, 0.34) 0%, transparent 68%),
        radial-gradient(48% 42% at 68% 24%, rgba(215, 215, 222, 0.28) 0%, transparent 66%),
        linear-gradient(160deg, #f3f3f5 0%, #e6e6eb 50%, #f6f6f7 100%);
      animation: docoVaporDrift 20s ease-in-out infinite alternate;
      will-change: transform;
    }

    @keyframes docoVaporDrift {
      0% {
        transform: translate3d(-2%, -1.5%, 0) scale(1);
      }
      50% {
        transform: translate3d(2%, 1.5%, 0) scale(1.05);
      }
      100% {
        transform: translate3d(-1.5%, 2%, 0) scale(1.03);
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
