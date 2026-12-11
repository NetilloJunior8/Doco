import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SoundFxService } from '../../core/services/sound-fx.service';
import { ThemeService } from '../../core/services/theme.service';
import { DocoTurnstileComponent } from '../../shared/components/doco-turnstile.component';

@Component({
  selector: 'doco-auth-page',
  standalone: true,
  imports: [FormsModule, RouterLink, DocoTurnstileComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="auth-shell">
      <div class="auth-topbar font-mono">
        <a routerLink="/" class="auth-back" (click)="playClick()">
          <span class="auth-back-arrow">‹</span>
          <span>VOLVER AL ARCHIVO</span>
        </a>
      </div>

      <div class="auth-stage">
        <div class="auth-panel">
          <div class="auth-brand">
            <img
              [src]="theme.isLight() ? '/assets/brand/doco-logo-light.png' : '/assets/brand/doco-logo-dark.png'"
              alt="Thedocoo"
              class="auth-logo"
              draggable="false"
            />
            <span class="auth-eyebrow font-mono">DECADES OF COOL // PANEL PRIVADO</span>
          </div>

          <form class="auth-form" (ngSubmit)="submit()">
            <div class="auth-field font-mono">
              <label for="auth-email" class="auth-label">CORREO ELECTRÓNICO</label>
              <input
                id="auth-email"
                type="email"
                [(ngModel)]="email"
                name="email"
                placeholder="usuario@thedocoo.com"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                required
              />
            </div>

            <div class="auth-field font-mono">
              <label for="auth-password" class="auth-label">CONTRASEÑA</label>
              <div class="password-wrap">
                <input
                  id="auth-password"
                  [type]="showPassword() ? 'text' : 'password'"
                  [(ngModel)]="password"
                  name="password"
                  placeholder="••••••••••••"
                  minlength="6"
                  autocomplete="current-password"
                  required
                />
                <button
                  type="button"
                  class="password-toggle font-mono"
                  (click)="togglePassword()"
                  [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                >
                  {{ showPassword() ? 'OCULTAR' : 'VER' }}
                </button>
              </div>
            </div>

            <doco-turnstile (tokenChange)="captchaToken.set($event)" />

            @if (error()) {
              <div class="auth-error font-mono" role="alert">
                {{ error() }}
              </div>
            }

            <button type="submit" class="auth-submit font-mono" [disabled]="loading()">
              <span>{{ loading() ? 'VERIFICANDO ACCESO...' : 'INGRESAR AL PANEL' }}</span>
              <span class="submit-arrow">→</span>
            </button>
          </form>

          <footer class="auth-foot font-mono">
            <span>ACCESO EXCLUSIVO DE ADMINISTRADOR</span>
            <span class="foot-dot">·</span>
            <span>SESIÓN PROTEGIDA</span>
          </footer>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .auth-shell {
      min-height: calc(100vh - 52px);
      min-height: calc(100dvh - 52px);
      display: flex;
      flex-direction: column;
      background: var(--bg-void);
      color: var(--text-bone);
    }

    .auth-topbar {
      padding: 1.25rem clamp(1.2rem, 3.5vw, 3rem) 0;
    }

    .auth-back {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      color: var(--text-dim);
      text-decoration: none;
      font-size: 0.68rem;
      letter-spacing: 0.14em;
      transition: color 0.15s ease;
    }

    .auth-back:hover {
      color: var(--text-bone);
    }

    .auth-back-arrow {
      font-size: 1.15rem;
      line-height: 1;
    }

    .auth-stage {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem 1.25rem 4rem;
    }

    .auth-panel {
      width: min(390px, 100%);
      padding: clamp(2rem, 5vw, 2.75rem) clamp(1.4rem, 4vw, 2.25rem);
      background: var(--bg-void);
      border: 1px solid var(--border-subtle);
      box-sizing: border-box;
    }

    .auth-brand {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 0.85rem;
      margin-bottom: 2.25rem;
    }

    .auth-logo {
      width: 112px;
      height: auto;
      display: block;
      user-select: none;
    }

    .auth-eyebrow {
      font-size: 0.62rem;
      letter-spacing: 0.2em;
      color: var(--text-dim);
      text-transform: uppercase;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .auth-field {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }

    .auth-label {
      font-size: 0.64rem;
      letter-spacing: 0.14em;
      color: var(--text-dim);
      text-transform: uppercase;
    }

    .auth-field input {
      width: 100%;
      box-sizing: border-box;
      padding: 0.85rem 0.9rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 0;
      color: var(--text-bone);
      font-family: inherit;
      font-size: 0.82rem;
      letter-spacing: 0.04em;
      outline: none;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .auth-field input::placeholder {
      color: var(--text-dim);
      opacity: 0.55;
    }

    .auth-field input:focus {
      border-color: var(--text-bone);
      background: var(--bg-void);
    }

    .password-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .password-wrap input {
      padding-right: 4.5rem;
    }

    .password-toggle {
      position: absolute;
      right: 0.65rem;
      background: transparent;
      border: none;
      color: var(--text-dim);
      font-size: 0.6rem;
      letter-spacing: 0.12em;
      cursor: pointer;
      padding: 0.35rem 0.4rem;
      transition: color 0.15s ease;
    }

    .password-toggle:hover {
      color: var(--text-bone);
    }

    .auth-error {
      padding: 0.7rem 0.85rem;
      border: 1px solid var(--text-bone);
      background: var(--bg-surface);
      color: var(--text-bone);
      font-size: 0.68rem;
      letter-spacing: 0.06em;
      line-height: 1.45;
      text-align: center;
    }

    .auth-submit {
      width: 100%;
      margin-top: 0.35rem;
      cursor: pointer;
      padding: 0.95rem 1.2rem;
      background: var(--text-bone);
      color: var(--bg-void);
      border: 1px solid var(--text-bone);
      border-radius: 0;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      display: flex;
      align-items: center;
      justify-content: space-between;
      transition: opacity 0.15s ease;
    }

    .auth-submit:hover:not(:disabled) {
      opacity: 0.86;
    }

    .auth-submit:disabled {
      opacity: 0.45;
      cursor: wait;
    }

    .submit-arrow {
      font-size: 0.95rem;
      line-height: 1;
    }

    .auth-foot {
      margin-top: 2rem;
      padding-top: 1.15rem;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 0.45rem;
      font-size: 0.58rem;
      letter-spacing: 0.12em;
      color: var(--text-dim);
      text-align: center;
    }

    .foot-dot {
      opacity: 0.5;
    }
  `]
})
export class AuthPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly soundFx = inject(SoundFxService);
  protected readonly theme = inject(ThemeService);

  protected readonly captchaToken = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);

  protected email = '';
  protected password = '';

  protected playClick(): void {
    this.soundFx.playClick();
  }

  protected togglePassword(): void {
    this.soundFx.playClick();
    this.showPassword.update((v) => !v);
  }

  protected submit(): void {
    this.soundFx.playClick();
    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.email, this.password, this.captchaToken()).subscribe({
      next: () => {
        this.loading.set(false);
        this.soundFx.playChime();
        const redirect = this.route.snapshot.queryParamMap.get('redirect');
        this.router.navigateByUrl(redirect || '/admin');
      },
      error: (err) => {
        this.error.set(err?.message || 'Credenciales inválidas.');
        this.loading.set(false);
      }
    });
  }
}
