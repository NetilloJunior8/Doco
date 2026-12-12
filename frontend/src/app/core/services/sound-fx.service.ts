import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'doco_fx_v1';

/**
 * Zero-latency tactile audio engine for iOS, Android, and Desktop.
 * Uses pre-rendered Web Audio API AudioBuffers (<5ms latency, zero stutter)
 * combined with a one-time silent HTMLAudioElement unlock + iOS AudioSession
 * ('playback') so sounds play cleanly and softly on iPhone with zero delay.
 */
@Injectable({ providedIn: 'root' })
export class SoundFxService {
  readonly isEnabled = signal(this.loadPreference());

  private ctx: AudioContext | null = null;
  private clickBuffer: AudioBuffer | null = null;
  private vaultBuffer: AudioBuffer | null = null;
  private chimeBuffer: AudioBuffer | null = null;
  private iosUnlocked = false;
  private lastClickAt = 0;

  constructor() {
    this.configureIosAudioSession();
    this.bindFirstGestureUnlock();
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
      this.playChime();
    }
    return next;
  }

  playClick(): void {
    if (!this.isEnabled()) return;
    const now = performance.now();
    if (now - this.lastClickAt < 40) return;
    this.lastClickAt = now;
    this.playBuffer('click', 0.18);
  }

  playChime(): void {
    if (!this.isEnabled()) return;
    this.playBuffer('chime', 0.15);
  }

  playVault(): void {
    if (!this.isEnabled()) return;
    this.playBuffer('vault', 0.16);
  }

  private configureIosAudioSession(): void {
    if (typeof navigator === 'undefined') return;
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession) {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore on browsers without AudioSession API
    }
  }

  private bindFirstGestureUnlock(): void {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this.unlockAudio();
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('pointerdown', unlock, true);
    };
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.buildBuffers(this.ctx);
    }
    return this.ctx;
  }

  private unlockAudio(): void {
    this.configureIosAudioSession();
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!this.iosUnlocked && typeof Audio !== 'undefined') {
      this.iosUnlocked = true;
      try {
        // Minimal 1-sample silent WAV to unlock iOS hardware media channel once
        const silent = new Audio(
          'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'
        );
        (silent as unknown as { playsInline: boolean }).playsInline = true;
        silent.volume = 0.01;
        silent.play().catch(() => {});
      } catch {
        // ignore
      }
    }
  }

  private playBuffer(kind: 'click' | 'vault' | 'chime', gainLevel: number): void {
    this.unlockAudio();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const buf =
      kind === 'click'
        ? this.clickBuffer
        : kind === 'vault'
          ? this.vaultBuffer
          : this.chimeBuffer;
    if (!buf) return;

    const trigger = () => {
      try {
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buf;
        gain.gain.value = gainLevel;
        source.connect(gain);
        gain.connect(ctx.destination);
        source.onended = () => {
          try {
            source.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
        };
        source.start(0);
      } catch {
        // ignore
      }
    };

    if (ctx.state === 'running') {
      trigger();
    } else {
      ctx.resume().then(trigger).catch(() => {});
    }
  }

  private buildBuffers(ctx: AudioContext): void {
    const sr = ctx.sampleRate || 44100;

    // Subtle crisp tactile click (38ms)
    this.clickBuffer = this.renderBuffer(ctx, sr, 0.038, (t) => {
      const freq = 680 * Math.exp(-t * 36);
      const env = Math.exp(-t * 85);
      return Math.sin(2 * Math.PI * freq * t) * env;
    });

    // Soft low vault thud (95ms)
    this.vaultBuffer = this.renderBuffer(ctx, sr, 0.095, (t) => {
      const freq = 160 * Math.exp(-t * 10);
      const env = Math.exp(-t * 28);
      return Math.sin(2 * Math.PI * freq * t) * env;
    });

    // Delicate 2-note confirmation chime (180ms)
    this.chimeBuffer = this.renderBuffer(ctx, sr, 0.18, (t) => {
      let s = 0;
      if (t >= 0) s += Math.sin(2 * Math.PI * 587.33 * t) * Math.exp(-t * 20);
      if (t >= 0.045) s += Math.sin(2 * Math.PI * 880 * (t - 0.045)) * Math.exp(-(t - 0.045) * 20);
      return s * 0.65;
    });
  }

  private renderBuffer(
    ctx: AudioContext,
    sampleRate: number,
    durationSec: number,
    sampleFn: (t: number) => number
  ): AudioBuffer {
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.max(-1, Math.min(1, sampleFn(i / sampleRate)));
    }
    return buffer;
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
