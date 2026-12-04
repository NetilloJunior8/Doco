import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export type ServerSleepStatus = 'sleeping' | 'waking' | 'awake';

const IDLE_SLEEP_MS = 10 * 60 * 1000; // 10 minutes
const WAKE_DURATION_SEC = 60; // 1 minute
const STORAGE_LAST_ACTIVE = 'thedocoo_last_activity_at';
const STORAGE_WAKE_UNTIL = 'thedocoo_wake_until';

@Injectable({ providedIn: 'root' })
export class ServerSleepService {
  private readonly destroyRef = inject(DestroyRef);

  readonly status = signal<ServerSleepStatus>('waking');
  readonly remainingSeconds = signal<number>(WAKE_DURATION_SEC);

  readonly progressPercent = computed(() => {
    const elapsed = WAKE_DURATION_SEC - this.remainingSeconds();
    return Math.min(100, Math.max(0, Math.round((elapsed / WAKE_DURATION_SEC) * 100)));
  });

  readonly formattedCountdown = computed(() => {
    const sec = Math.max(0, this.remainingSeconds());
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  });

  private idleTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private wakeIntervalId: ReturnType<typeof setInterval> | null = null;
  private lastActivityWriteAt = 0;

  constructor() {
    if (typeof window === 'undefined') {
      this.status.set('awake');
      return;
    }

    this.initLifecycle();
    this.registerActivityListeners();

    this.destroyRef.onDestroy(() => {
      this.clearIdleTimer();
      this.clearWakeInterval();
    });
  }

  /**
   * Starts the 1-minute wake-up countdown, pinging the backend health endpoint
   * in parallel so the server instance warms up while the UI loads.
   */
  startWakeUp(durationSec: number = WAKE_DURATION_SEC): void {
    this.clearIdleTimer();
    this.clearWakeInterval();

    const safeSeconds = Math.max(1, Math.min(WAKE_DURATION_SEC, Math.ceil(durationSec)));
    const wakeUntil = Date.now() + safeSeconds * 1000;
    this.writeStorage(STORAGE_WAKE_UNTIL, String(wakeUntil));

    this.status.set('waking');
    this.remainingSeconds.set(safeSeconds);
    this.pingBackendHealth();

    this.wakeIntervalId = setInterval(() => {
      const left = Math.max(0, Math.ceil((wakeUntil - Date.now()) / 1000));
      this.remainingSeconds.set(left);

      if (left <= 0) {
        this.finishWakeUp();
      }
    }, 250);
  }

  private initLifecycle(): void {
    const now = Date.now();
    const wakeUntilRaw = this.readStorage(STORAGE_WAKE_UNTIL);
    if (wakeUntilRaw) {
      const wakeUntil = Number(wakeUntilRaw);
      if (Number.isFinite(wakeUntil) && wakeUntil > now) {
        const remaining = Math.ceil((wakeUntil - now) / 1000);
        this.startWakeUp(remaining);
        return;
      }
      this.removeStorage(STORAGE_WAKE_UNTIL);
    }

    const lastActiveRaw = this.readStorage(STORAGE_LAST_ACTIVE);
    const lastActive = lastActiveRaw ? Number(lastActiveRaw) : 0;

    if (!lastActive || !Number.isFinite(lastActive) || now - lastActive >= IDLE_SLEEP_MS) {
      // Asleep on arrival (first visit or >= 10 minutes idle): boot for 1 minute
      this.startWakeUp(WAKE_DURATION_SEC);
      return;
    }

    // Still within the 10-minute active window
    this.status.set('awake');
    const remainingIdleMs = Math.max(1000, IDLE_SLEEP_MS - (now - lastActive));
    this.scheduleIdleSleep(remainingIdleMs);
  }

  private finishWakeUp(): void {
    this.clearWakeInterval();
    this.removeStorage(STORAGE_WAKE_UNTIL);
    const now = Date.now();
    this.lastActivityWriteAt = now;
    this.writeStorage(STORAGE_LAST_ACTIVE, String(now));
    this.status.set('awake');
    this.scheduleIdleSleep(IDLE_SLEEP_MS);
  }

  private scheduleIdleSleep(delayMs: number): void {
    this.clearIdleTimer();
    this.idleTimeoutId = setTimeout(() => {
      this.enterSleepMode();
    }, delayMs);
  }

  private enterSleepMode(): void {
    this.clearIdleTimer();
    this.clearWakeInterval();
    this.removeStorage(STORAGE_LAST_ACTIVE);
    this.removeStorage(STORAGE_WAKE_UNTIL);
    this.remainingSeconds.set(WAKE_DURATION_SEC);
    this.status.set('sleeping');
  }

  private registerActivityListeners(): void {
    const onActivity = () => {
      if (this.status() !== 'awake') return;
      const now = Date.now();
      // Throttle storage writes & timer resets to once every 3 seconds
      if (now - this.lastActivityWriteAt < 3000) return;
      this.lastActivityWriteAt = now;
      this.writeStorage(STORAGE_LAST_ACTIVE, String(now));
      this.scheduleIdleSleep(IDLE_SLEEP_MS);
    };

    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'scroll',
      'touchstart',
      'mousemove'
    ];

    events.forEach((evt) => {
      window.addEventListener(evt, onActivity, { passive: true });
    });

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && this.status() === 'awake') {
        const lastRaw = this.readStorage(STORAGE_LAST_ACTIVE);
        const last = lastRaw ? Number(lastRaw) : 0;
        if (!last || Date.now() - last >= IDLE_SLEEP_MS) {
          this.enterSleepMode();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    this.destroyRef.onDestroy(() => {
      events.forEach((evt) => window.removeEventListener(evt, onActivity));
      document.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }

  private pingBackendHealth(): void {
    try {
      const healthUrl = `${environment.apiBaseUrl}/health`;
      fetch(healthUrl, { method: 'GET', mode: 'cors', cache: 'no-store' }).catch(() => {
        // Ignore network errors while backend is cold-starting
      });
    } catch {
      // Ignore fetch errors in restricted environments
    }
  }

  private clearIdleTimer(): void {
    if (this.idleTimeoutId !== null) {
      clearTimeout(this.idleTimeoutId);
      this.idleTimeoutId = null;
    }
  }

  private clearWakeInterval(): void {
    if (this.wakeIntervalId !== null) {
      clearInterval(this.wakeIntervalId);
      this.wakeIntervalId = null;
    }
  }

  private readStorage(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  private removeStorage(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }
}
