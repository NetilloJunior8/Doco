import { Injectable, computed, signal } from '@angular/core';

export type DocoTheme = 'dark' | 'light' | 'vapor' | 'studio' | 'custom';

export interface SiteBackgroundConfig {
  defaultMode: DocoTheme;
  customUrl: string;
  customContrast: 'dark' | 'light';
  overlayOpacity: number;
}

export const DEFAULT_SITE_BACKGROUND: SiteBackgroundConfig = {
  defaultMode: 'dark',
  customUrl: '',
  customContrast: 'dark',
  overlayOpacity: 0.42
};

const THEME_STORAGE_KEY = 'doco_theme_v1';
const BG_MODE_STORAGE_KEY = 'doco_bg_mode_v1';
const BG_USER_OVERRIDE_KEY = 'doco_bg_user_override_v1';
const BG_CONFIG_CACHE_KEY = 'doco_bg_config_v1';
const BG_DEFAULT_HASH_KEY = 'doco_bg_default_hash_v1';

const VALID_MODES = new Set<DocoTheme>(['dark', 'light', 'vapor', 'studio', 'custom']);

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly siteConfigSignal = signal<SiteBackgroundConfig>(this.loadCachedConfig());
  private readonly themeSignal = signal<DocoTheme>(this.loadInitialMode());

  readonly theme = this.themeSignal.asReadonly();
  readonly siteBackground = this.siteConfigSignal.asReadonly();
  readonly hasCustomBackground = computed(() => !!this.siteConfigSignal().customUrl.trim());

  readonly isLight = computed(() => {
    const mode = this.themeSignal();
    if (mode === 'light' || mode === 'studio') return true;
    if (mode === 'custom') return this.siteConfigSignal().customContrast === 'light';
    return false;
  });

  readonly modeLabel = computed(() => {
    const mode = this.themeSignal();
    switch (mode) {
      case 'light':
        return 'WHITE';
      case 'vapor':
        return 'HUMO';
      case 'studio':
        return 'ESTUDIO';
      case 'custom':
        return 'FONDO';
      default:
        return 'DARK';
    }
  });

  constructor() {
    const mode = this.themeSignal();
    if (mode === 'custom' && !this.hasCustomBackground()) {
      this.themeSignal.set('dark');
    }
    this.applyThemeToDom(this.themeSignal(), false);
  }

  toggle(): void {
    const next: DocoTheme = this.isLight() ? 'dark' : 'light';
    this.selectBackground(next);
  }

  setTheme(mode: DocoTheme): void {
    this.selectBackground(mode);
  }

  selectBackground(mode: DocoTheme): void {
    const safeMode: DocoTheme =
      mode === 'custom' ? (this.siteConfigSignal().customContrast === 'light' ? 'light' : 'dark') : VALID_MODES.has(mode) ? mode : 'dark';
    this.themeSignal.set(safeMode);
    this.applyThemeToDom(safeMode, true);
  }

  applySiteBackgroundConfig(cfg?: Partial<SiteBackgroundConfig> | null, forcePreview = false): void {
    const clean = this.normalizeConfig(cfg);
    const nextJson = JSON.stringify(clean);
    const prevJson = JSON.stringify(this.siteConfigSignal());

    if (!forcePreview && nextJson === prevJson) {
      return;
    }

    const defaultHash = `${clean.defaultMode}|${clean.customContrast}|${clean.overlayOpacity}|${clean.customUrl.length}`;
    let prevHash = '';
    try {
      prevHash = localStorage.getItem(BG_DEFAULT_HASH_KEY) || '';
    } catch {
      // Ignore storage errors
    }

    this.siteConfigSignal.set(clean);
    try {
      localStorage.setItem(BG_CONFIG_CACHE_KEY, nextJson);
      localStorage.setItem(BG_DEFAULT_HASH_KEY, defaultHash);
    } catch {
      // Ignore storage quota restrictions for large data URLs
    }

    const userOverrode = this.hasUserOverride();
    const adminChangedDefault = !!prevHash && prevHash !== defaultHash;
    if (forcePreview || !userOverrode || adminChangedDefault) {
      const target: DocoTheme =
        clean.defaultMode === 'custom' ? (clean.customContrast === 'light' ? 'light' : 'dark') : clean.defaultMode;
      this.themeSignal.set(target);
      this.applyThemeToDom(target, false);
    } else if (this.themeSignal() === 'custom') {
      const fallback: DocoTheme = clean.customContrast === 'light' ? 'light' : 'dark';
      this.themeSignal.set(fallback);
      this.applyThemeToDom(fallback, false);
    } else {
      // Refresh contrast attribute in case customContrast changed
      this.applyThemeToDom(this.themeSignal(), false);
    }
  }

  private normalizeConfig(cfg?: Partial<SiteBackgroundConfig> | null): SiteBackgroundConfig {
    const mode = VALID_MODES.has(cfg?.defaultMode as DocoTheme)
      ? (cfg!.defaultMode as DocoTheme)
      : DEFAULT_SITE_BACKGROUND.defaultMode;
    const rawUrl = typeof cfg?.customUrl === 'string' ? cfg.customUrl.trim() : '';
    const lowerUrl = rawUrl.toLowerCase();
    const safeUrl =
      (rawUrl.startsWith('https://') ||
        rawUrl.startsWith('http://') ||
        (lowerUrl.startsWith('data:image/') && !lowerUrl.startsWith('data:image/svg')) ||
        rawUrl.startsWith('/assets/'))
        ? rawUrl
        : '';
    const contrast: 'dark' | 'light' = cfg?.customContrast === 'light' ? 'light' : 'dark';
    const rawOpacity = Number(cfg?.overlayOpacity);
    const overlayOpacity = Number.isFinite(rawOpacity)
      ? Math.max(0, Math.min(0.8, rawOpacity))
      : DEFAULT_SITE_BACKGROUND.overlayOpacity;

    return {
      defaultMode: mode,
      customUrl: safeUrl,
      customContrast: contrast,
      overlayOpacity
    };
  }

  private applyThemeToDom(mode: DocoTheme, isUserChoice: boolean): void {
    const isLightContrast =
      mode === 'light' ||
      mode === 'studio' ||
      (mode === 'custom' && this.siteConfigSignal().customContrast === 'light');
    const dataTheme = isLightContrast ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', dataTheme);
    document.documentElement.setAttribute('data-bg-mode', mode);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', dataTheme === 'light' ? '#ffffff' : '#000000');
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, dataTheme);
      localStorage.setItem(BG_MODE_STORAGE_KEY, mode);
      if (isUserChoice) {
        localStorage.setItem(BG_USER_OVERRIDE_KEY, '1');
      }
    } catch {
      // Ignore storage restrictions
    }
  }

  private hasUserOverride(): boolean {
    try {
      return localStorage.getItem(BG_USER_OVERRIDE_KEY) === '1';
    } catch {
      return false;
    }
  }

  private loadInitialMode(): DocoTheme {
    try {
      const savedMode = localStorage.getItem(BG_MODE_STORAGE_KEY) as DocoTheme | null;
      if (savedMode && VALID_MODES.has(savedMode)) {
        return savedMode === 'custom' ? (this.siteConfigSignal().customContrast === 'light' ? 'light' : 'dark') : savedMode;
      }
      const savedLegacy = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedLegacy === 'light' || savedLegacy === 'dark') {
        return savedLegacy;
      }
    } catch {
      // Ignore storage errors
    }
    return this.siteConfigSignal().defaultMode;
  }

  private loadCachedConfig(): SiteBackgroundConfig {
    try {
      const raw = localStorage.getItem(BG_CONFIG_CACHE_KEY);
      if (!raw) return { ...DEFAULT_SITE_BACKGROUND };
      return this.normalizeConfig(JSON.parse(raw) as Partial<SiteBackgroundConfig>);
    } catch {
      return { ...DEFAULT_SITE_BACKGROUND };
    }
  }
}
