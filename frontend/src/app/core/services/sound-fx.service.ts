import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'doco_fx_v1';

/**
 * Lightweight tactile synthesizer using the native Web Audio API.
 * Enabled by default across Desktop, Android, and iOS Safari with
 * automatic first-gesture unlock so every visitor hears audio feedback.
 */
@Injectable({ providedIn: 'root' })
export class SoundFxService {
  private audioCtx: AudioContext | null = null;
  private unlocked = false;
  readonly isEnabled = signal(this.loadPreference());

  constructor() {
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
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const startPlay = () => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.05);
      };

      if (ctx.state === 'suspended') {
        ctx.resume().then(startPlay).catch(() => {});
      } else {
        startPlay();
      }
    } catch {
      // Audio autoplay policy fallback
    }
  }

  playChime(): void {
    if (!this.isEnabled()) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const startPlay = () => {
        const now = ctx.currentTime;
        [587.33, 880, 1174.66].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.05);

          gain.gain.setValueAtTime(0.07, now + idx * 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.22);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now + idx * 0.05);
          osc.stop(now + idx * 0.05 + 0.23);
        });
      };

      if (ctx.state === 'suspended') {
        ctx.resume().then(startPlay).catch(() => {});
      } else {
        startPlay();
      }
    } catch {
      // Silently catch
    }
  }

  playVault(): void {
    if (!this.isEnabled()) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const startPlay = () => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);

        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.13);
      };

      if (ctx.state === 'suspended') {
        ctx.resume().then(startPlay).catch(() => {});
      } else {
        startPlay();
      }
    } catch {
      // Silently catch
    }
  }

  private registerGlobalUnlock(): void {
    if (typeof window === 'undefined') return;
    const onFirstGesture = () => {
      this.unlockAudio();
      if (this.unlocked) {
        window.removeEventListener('touchstart', onFirstGesture, true);
        window.removeEventListener('pointerdown', onFirstGesture, true);
        window.removeEventListener('click', onFirstGesture, true);
        window.removeEventListener('keydown', onFirstGesture, true);
      }
    };
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
  }

  private unlockAudio(): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      // Silent 1-sample buffer unlocks iOS Safari Web Audio on first user gesture
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      this.unlocked = true;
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
      // Default ON for all visitors unless explicitly turned off
      return saved === null ? true : saved !== 'false';
    } catch {
      return true;
    }
  }
}
