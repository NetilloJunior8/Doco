import { Injectable, computed, signal } from '@angular/core';

export type DocoTheme = 'dark' | 'light';

const THEME_STORAGE_KEY = 'doco_theme_v1';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly themeSignal = signal<DocoTheme>(this.loadInitialTheme());

  readonly theme = this.themeSignal.asReadonly();
  readonly isLight = computed(() => this.themeSignal() === 'light');

  constructor() {
    this.applyThemeToDom(this.themeSignal());
  }

  toggle(): void {
    const next: DocoTheme = this.themeSignal() === 'dark' ? 'light' : 'dark';
    this.applyThemeToDom(next);
    this.themeSignal.set(next);
  }

  setTheme(mode: DocoTheme): void {
    this.applyThemeToDom(mode);
    this.themeSignal.set(mode);
  }

  private applyThemeToDom(current: DocoTheme): void {
    document.documentElement.setAttribute('data-theme', current);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', current === 'light' ? '#ffffff' : '#000000');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, current);
    } catch {
      // Ignore storage restrictions
    }
  }

  private loadInitialTheme(): DocoTheme {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'dark';
  }
}
