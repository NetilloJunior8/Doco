import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'doco_fx_v1';

/**
 * Tactile Web Audio synthesizer optimized for iOS Safari, Android Chrome, and Desktop.
 * - Configures iOS 17+ AudioSession to 'playback' so sound works even with silent switch.
 * - Unlocks and schedules oscillators synchronously inside the user-gesture stack.
 * - Re-resumes AudioContext automatically after tab switches or screen lock.
 */
@Injectable({ providedIn: 'root' })
export class SoundFxService {
  private audioCtx: AudioContext | null = null;
  readonly isEnabled = signal(this.loadPreference());

  constructor() {
    this.configureIosAudioSession();
    this.registerGlobalUnlock();
  }

  toggle(): boolean {
    const next = !this.isEnabled();
    this.isEnabled.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // ignore storage error
    }
    if (next) {
      this.unlockAudio();
      this.playChime();
    }
    return next;
  }

  playClick(): void {
    if (!this.isEnabled()) return;
    const ctx = this.prepareContextSync();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // Ignore autoplay errors before first gesture
    }
  }

  playChime(): void {
    if (!this.isEnabled()) return;
    const ctx = this.prepareContextSync();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      [587.33, 880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);

        gain.gain.setValueAtTime(0.08, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.23);
      });
    } catch {
      // Silently catch
    }
  }

  playVault(): void {
    if (!this.isEnabled()) return;
    const ctx = this.prepareContextSync();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // Silently catch
    }
  }

  private configureIosAudioSession(): void {
    if (typeof navigator === 'undefined') return;
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession) {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Not supported on non-iOS browsers
    }
  }

  private registerGlobalUnlock(): void {
    if (typeof window === 'undefined') return;
    const onGesture = () => {
      this.unlockAudio();
    };
    window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
    window.addEventListener('touchend', onGesture, { capture: true, passive: true });
    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    window.addEventListener('click', onGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGesture, { capture: true, passive: true });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.audioCtx?.state === 'suspended') {
          this.audioCtx.resume().catch(() => {});
        }
      });
    }
  }

  private prepareContextSync(): AudioContext | null {
    const ctx = this.getAudioContext();
    if (!ctx) return null;
    this.configureIosAudioSession();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  private unlockAudio(): void {
    const ctx = this.prepareContextSync();
    if (!ctx) return;
    try {
      // Silent 1-sample buffer unlocks iOS Safari Web Audio synchronously inside gesture
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // ignore unlock errors
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    return this.audioCtx;
  }

  private loadPreference(): boolean {
    if (typeof localStorage === 'undefined') return true;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === null ? true : saved !== 'false';
    } catch {
      return true;
    }
  }
}
