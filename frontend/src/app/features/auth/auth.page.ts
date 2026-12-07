import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { DocoTurnstileComponent } from '../../shared/components/doco-turnstile.component';

@Component({
  selector: 'doco-auth-page',
  standalone: true,
  imports: [FormsModule, DocoTurnstileComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="doco-container auth-wrap">
      <div class="auth-card">
        <div class="auth-head font-mono">
          <span class="auth-eyebrow">// ACCESO PRIVADO THEDOCOO</span>
          <h1 class="auth-title">SESIÓN DE DUEÑO</h1>
          <p class="auth-sub">Solo el dueño autorizado puede iniciar sesión para subir prendas e imágenes al catálogo.</p>
        </div>

        <form (ngSubmit)="submit()">
          <label class="font-mono">
            <span>CORREO DEL DUEÑO</span>
            <input type="email" [(ngModel)]="email" name="email" placeholder="admin@thedocoo.com" autocomplete="username" required />
          </label>

          <label class="font-mono">
            <span>CONTRASEÑA</span>
            <input type="password" [(ngModel)]="password" name="password" minlength="6" autocomplete="current-password" required />
          </label>

          <doco-turnstile (tokenChange)="captchaToken.set($event)" />

          @if (error()) {
            <p class="auth-error font-mono">{{ error() }}</p>
          }

          <button type="submit" class="auth-submit font-mono" [disabled]="loading()">
            {{ loading() ? 'VERIFICANDO...' : 'ENTRAR AL PANEL →' }}
          </button>
        </form>
      </div>
    </section>
  `,
  styles: [`
    .auth-wrap {
      padding: 4.5rem 1rem;
      display: grid;
      place-items: center;
    }
    .auth-card {
      width: min(440px, 100%);
      padding: 2rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-card);
    }
    .auth-head {
      margin-bottom: 1.5rem;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 1rem;
    }
    .auth-eyebrow {
      display: block;
      font-size: 0.65rem;
      color: var(--text-dim);
      letter-spacing: 0.14em;
      margin-bottom: 0.35rem;
    }
    .auth-title {
      margin: 0 0 0.4rem;
      font-size: 1rem;
      letter-spacing: 0.12em;
      color: var(--text-bone);
    }
    .auth-sub {
      margin: 0;
      font-size: 0.72rem;
      line-height: 1.45;
      color: var(--text-muted);
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      margin-bottom: 1rem;
      font-size: 0.72rem;
      letter-spacing: 0.08em;
      color: var(--text-muted);
    }
    input {
      padding: 0.75rem 0.8rem;
      background: var(--bg-void);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sharp);
      color: var(--text-bone);
    }
    .auth-error {
      margin-top: 0.85rem;
      color: var(--accent-crimson);
      font-size: 0.74rem;
    }
    .auth-submit {
      width: 100%;
      margin-top: 1.25rem;
      cursor: pointer;
      padding: 0.9rem;
      background: var(--text-bone);
      color: var(--bg-void);
      border: none;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.1em;
    }
  `]
})
export class AuthPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly captchaToken = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected email = '';
  protected password = '';

  protected submit(): void {
    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.email, this.password, this.captchaToken()).subscribe({
      next: () => {
        this.loading.set(false);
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
