import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ServerSleepService } from '../../core/services/server-sleep.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'doco-server-sleep-overlay',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (sleep.status() !== 'awake') {
      <div
        class="sleep-overlay font-mono"
        role="dialog"
        aria-modal="true"
        aria-live="polite"
        aria-label="Estado del servidor Thedocoo"
      >
        <div class="sleep-box">
          <img
            [src]="theme.isLight() ? '/assets/brand/doco-logo-dark.png' : '/assets/brand/doco-logo-light.png'"
            alt="Thedocoo"
            class="sleep-logo"
          />

          @if (sleep.status() === 'sleeping') {
            <div class="sleep-badge">
              <span class="dot dot--idle"></span>
              <span>STANDBY // 10 MIN SIN ACTIVIDAD</span>
            </div>

            <h1 class="sleep-title">SERVIDOR DORMIDO</h1>
            <p class="sleep-desc">
              La instancia entró en suspensión automática tras 10 minutos de inactividad.
            </p>

            <button
              type="button"
              class="wake-btn font-mono"
              (click)="sleep.startWakeUp()"
            >
              [ ENCENDER SERVIDOR · 1 MIN ]
            </button>
          } @else {
            <div class="sleep-badge">
              <span class="dot dot--waking"></span>
              <span>SERVIDOR DORMIDO // CARGANDO</span>
            </div>

            <h1 class="sleep-title">INICIANDO INSTANCIA...</h1>
            <p class="sleep-desc">{{ phaseMessage() }}</p>

            <div class="progress-track" role="progressbar" [attr.aria-valuenow]="sleep.progressPercent()" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" [style.width.%]="sleep.progressPercent()"></div>
            </div>

            <div class="countdown-row">
              <span class="countdown-clock">{{ sleep.formattedCountdown() }}</span>
              <span class="countdown-hint">ESPERA 1 MINUTO PARA HABILITARSE</span>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .sleep-overlay {
      position: fixed;
      inset: 0;
      z-index: 200000;
      background: var(--bg-void);
      color: var(--text-bone);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
      box-sizing: border-box;
      user-select: none;
    }

    .sleep-box {
      width: 100%;
      max-width: 420px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 1.15rem;
    }

    .sleep-logo {
      height: clamp(32px, 6vw, 44px);
      width: auto;
      opacity: 0.92;
      margin-bottom: 0.4rem;
    }

    .sleep-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.68rem;
      letter-spacing: 0.14em;
      color: var(--text-muted);
      border: 1px solid var(--border-subtle);
      padding: 0.35rem 0.75rem;
    }

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
    }

    .dot--idle {
      background: var(--text-dim);
    }

    .dot--waking {
      background: var(--text-bone);
      animation: pulseDot 1s infinite ease-in-out;
    }

    @keyframes pulseDot {
      0%, 100% { opacity: 0.25; transform: scale(0.85); }
      50% { opacity: 1; transform: scale(1.1); }
    }

    .sleep-title {
      margin: 0;
      font-size: clamp(1rem, 3.2vw, 1.25rem);
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }

    .sleep-desc {
      margin: 0;
      font-size: 0.74rem;
      line-height: 1.6;
      color: var(--text-muted);
      letter-spacing: 0.04em;
      max-width: 38ch;
    }

    .progress-track {
      width: 100%;
      height: 3px;
      background: var(--border-subtle);
      overflow: hidden;
      margin-top: 0.25rem;
    }

    .progress-fill {
      height: 100%;
      background: var(--text-bone);
      transition: width 0.25s linear;
    }

    .countdown-row {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      font-size: 0.68rem;
      letter-spacing: 0.1em;
      color: var(--text-dim);
    }

    .countdown-clock {
      color: var(--text-bone);
      font-weight: 700;
      font-size: 0.85rem;
    }

    .wake-btn {
      margin-top: 0.5rem;
      background: var(--text-bone);
      color: var(--bg-void);
      border: 1px solid var(--text-bone);
      padding: 0.85rem 1.4rem;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      cursor: pointer;
      transition: opacity 0.15s ease;
    }

    .wake-btn:hover {
      opacity: 0.85;
    }
  `]
})
export class DocoServerSleepOverlayComponent {
  readonly sleep = inject(ServerSleepService);
  readonly theme = inject(ThemeService);

  readonly phaseMessage = computed(() => {
    const sec = this.sleep.remainingSeconds();
    if (sec > 40) return 'Despertando contenedor y asignando memoria...';
    if (sec > 18) return 'Cargando catálogo y sincronizando inventario...';
    return 'Verificando estado del servidor para habilitar acceso...';
  });
}
