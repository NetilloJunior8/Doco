import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'doco_fx_v1';

/**
 * Cross-platform tactile audio engine built on in-memory WAV HTMLAudioElements.
 * Unlike raw Web Audio OscillatorNodes—which iOS Safari mutes on the hardware
 * silent switch or suspends across tab switches—HTMLAudioElement playback
 * routes through the media channel and plays reliably on iPhone, Android, and Desktop.
 */
@Injectable({ providedIn: 'root' })
export class SoundFxService {
  readonly isEnabled = signal(this.loadPreference());

  private clickAudio: HTMLAudioElement | null = null;
  private chimeAudio: HTMLAudioElement | null = null;
  private vaultAudio: HTMLAudioElement | null = null;

  constructor() {
    this.configureIosAudioSession();
    this.initAudioElements();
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
    this.playElement(this.clickAudio);
  }

  playChime(): void {
    if (!this.isEnabled()) return;
    this.playElement(this.chimeAudio);
  }

  playVault(): void {
    if (!this.isEnabled()) return;
    this.playElement(this.vaultAudio);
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

  private playElement(el: HTMLAudioElement | null): void {
    if (!el) return;
    this.configureIosAudioSession();
    try {
      el.currentTime = 0;
      const promise = el.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {
      // Ignore playback errors in non-interactive contexts
    }
  }

  private initAudioElements(): void {
    if (typeof window === 'undefined' || typeof btoa === 'undefined') {
      return;
    }
    try {
      this.clickAudio = this.makeAudio(this.buildToneWavDataUri(0.055, (t) => {
        const freq = 760 * Math.exp(-t * 32);
        const env = Math.exp(-t * 60);
        return Math.sin(2 * Math.PI * freq * t) * env * 0.55;
      }));

      this.vaultAudio = this.makeAudio(this.buildToneWavDataUri(0.13, (t) => {
        const freq = 175 * Math.exp(-t * 9);
        const env = Math.exp(-t * 22);
        return Math.sin(2 * Math.PI * freq * t) * env * 0.55;
      }));

      this.chimeAudio = this.makeAudio(this.buildToneWavDataUri(0.24, (t) => {
        let s = 0;
        if (t >= 0) s += Math.sin(2 * Math.PI * 587.33 * t) * Math.exp(-t * 16);
        if (t >= 0.05) s += Math.sin(2 * Math.PI * 880 * (t - 0.05)) * Math.exp(-(t - 0.05) * 16);
        if (t >= 0.1) s += Math.sin(2 * Math.PI * 1174.66 * (t - 0.1)) * Math.exp(-(t - 0.1) * 16);
        return s * 0.32;
      }));
    } catch {
      // Ignore in restricted environments
    }
  }

  private makeAudio(dataUri: string): HTMLAudioElement {
    const audio = new Audio(dataUri);
    audio.preload = 'auto';
    audio.volume = 0.9;
    (audio as unknown as { playsInline: boolean }).playsInline = true;
    return audio;
  }

  private buildToneWavDataUri(durationSec: number, sampleFn: (t: number) => number): string {
    const sampleRate = 22050;
    const numSamples = Math.floor(sampleRate * durationSec);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    for (let i = 0; i < numSamples; i++) {
      const sample = Math.max(-1, Math.min(1, sampleFn(i / sampleRate)));
      view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }

    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `data:audio/wav;base64,${btoa(binary)}`;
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
