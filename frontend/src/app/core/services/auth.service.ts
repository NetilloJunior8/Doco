import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, tap, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse } from '../models/catalog.models';

const AUTH_STORAGE_KEY = 'thedocoo_supabase_auth_v2';
const LOCK_STORAGE_KEY = 'thedocoo_auth_lock_v1';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const EXPIRY_BUFFER_MS = 2 * 60 * 1000; // Refresh proactively 2 min before expiry

const ALLOWED_OWNER_EMAILS = new Set(['admin@thedocoo.com', 'admin@doco.mx']);

interface SupabaseAuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  user?: {
    email?: string;
  };
}

interface StoredSession extends AuthResponse {
  refreshToken?: string;
  expiresAt?: number;
}

interface LockState {
  failures: number;
  lockedUntil: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly supabaseAuthUrl = `${environment.supabaseUrl}/auth/v1`;

  private readonly sessionSignal = signal<StoredSession | null>(this.loadSession());
  private refreshInFlight$: Observable<string | null> | null = null;
  readonly needsReconnect = signal<boolean>(false);

  readonly session = this.sessionSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.sessionSignal() !== null);
  readonly isAdmin = computed(() => this.sessionSignal()?.role === 'ROLE_ADMIN');
  readonly token = computed(() => this.sessionSignal()?.accessToken ?? null);
  readonly isServerAuthenticated = computed(() => {
    if (this.needsReconnect()) return false;
    const t = this.sessionSignal()?.accessToken;
    return !!t && t.split('.').length === 3;
  });

  login(email: string, password: string, _captchaToken: string | null): Observable<AuthResponse> {
    const lockRemainingMs = this.getLockRemainingMs();
    if (lockRemainingMs > 0) {
      const mins = Math.ceil(lockRemainingMs / 60000);
      return throwError(
        () => new Error(`Demasiados intentos fallidos. Espera ${mins} min para volver a intentar.`)
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!ALLOWED_OWNER_EMAILS.has(cleanEmail)) {
      this.recordFailure();
      return throwError(() => new Error('Acceso denegado. Solo el dueño puede iniciar sesión.'));
    }

    const headers = new HttpHeaders({
      apikey: environment.supabaseKey,
      'Content-Type': 'application/json'
    });

    return this.http
      .post<SupabaseAuthResponse>(
        `${this.supabaseAuthUrl}/token?grant_type=password`,
        { email: cleanEmail, password },
        { headers }
      )
      .pipe(
        timeout(15000),
        map((res) => {
          const authEmail = (res.user?.email || cleanEmail).toLowerCase();
          if (!ALLOWED_OWNER_EMAILS.has(authEmail) || !res.access_token) {
            throw new Error('Acceso denegado. Solo el dueño puede iniciar sesión.');
          }
          const stored: StoredSession = {
            accessToken: res.access_token,
            tokenType: res.token_type || 'Bearer',
            expiresInMs: (res.expires_in || 3600) * 1000,
            fullName: 'Dueño Thedocoo',
            email: authEmail,
            role: 'ROLE_ADMIN',
            refreshToken: res.refresh_token,
            expiresAt: Date.now() + (res.expires_in || 3600) * 1000
          };
          return stored;
        }),
        tap((stored) => {
          this.clearFailures();
          this.needsReconnect.set(false);
          this.persistSession(stored);
        }),
        catchError(() => {
          this.recordFailure();
          return throwError(() => new Error('Credenciales incorrectas. Verifica correo y contraseña.'));
        })
      );
  }

  /**
   * Returns a valid access token, proactively refreshing it if it is expired or
   * about to expire within 2 minutes. Uses a single-flight lock so concurrent
   * writes never trigger duplicate refresh calls.
   */
  ensureFreshToken(): Observable<string | null> {
    const current = this.sessionSignal();
    if (!current?.accessToken) {
      return of(null);
    }
    if (!this.isTokenExpiringSoon(current)) {
      return of(current.accessToken);
    }
    if (!current.refreshToken) {
      return of(current.accessToken);
    }
    return this.refreshSession().pipe(catchError(() => of(current.accessToken)));
  }

  /**
   * Silently refreshes the admin session in the background if close to expiry.
   */
  refreshSessionIfNeeded(): void {
    const current = this.sessionSignal();
    if (!current?.refreshToken) return;
    if (this.isTokenExpiringSoon(current)) {
      this.refreshSession().subscribe({ error: () => {} });
    }
  }

  refreshSession(): Observable<string | null> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    const current = this.sessionSignal();
    if (!current?.refreshToken) {
      return throwError(() => new Error('Sin refresh token.'));
    }

    const headers = new HttpHeaders({
      apikey: environment.supabaseKey,
      'Content-Type': 'application/json'
    });

    this.refreshInFlight$ = this.http
      .post<SupabaseAuthResponse>(
        `${this.supabaseAuthUrl}/token?grant_type=refresh_token`,
        { refresh_token: current.refreshToken },
        { headers }
      )
      .pipe(
        timeout(15000),
        map((res) => {
          const stored: StoredSession = {
            ...current,
            accessToken: res.access_token,
            refreshToken: res.refresh_token || current.refreshToken,
            expiresInMs: (res.expires_in || 3600) * 1000,
            expiresAt: Date.now() + (res.expires_in || 3600) * 1000
          };
          this.needsReconnect.set(false);
          this.persistSession(stored);
          return stored.accessToken;
        }),
        catchError((err: unknown) => {
          const status = (err as { status?: number })?.status;
          if (status === 400 || status === 401 || status === 403) {
            this.needsReconnect.set(true);
          }
          return throwError(() => err);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1)
      );

    return this.refreshInFlight$;
  }

  logout(): void {
    this.refreshInFlight$ = null;
    this.needsReconnect.set(false);
    this.sessionSignal.set(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem('doco_auth_v1');
    } catch {
      // Ignore storage failures
    }
  }

  private isTokenExpiringSoon(session: StoredSession): boolean {
    if (session.expiresAt && Number.isFinite(session.expiresAt)) {
      return Date.now() >= session.expiresAt - EXPIRY_BUFFER_MS;
    }
    // Fallback: decode JWT exp claim directly
    try {
      const parts = session.accessToken.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
        if (payload.exp) {
          return Date.now() >= payload.exp * 1000 - EXPIRY_BUFFER_MS;
        }
      }
    } catch {
      // Ignore decode error
    }
    return false;
  }

  private getLockRemainingMs(): number {
    if (typeof localStorage === 'undefined') return 0;
    try {
      const raw = localStorage.getItem(LOCK_STORAGE_KEY);
      if (!raw) return 0;
      const state = JSON.parse(raw) as LockState;
      if (state.lockedUntil && state.lockedUntil > Date.now()) {
        return state.lockedUntil - Date.now();
      }
      return 0;
    } catch {
      return 0;
    }
  }

  private recordFailure(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(LOCK_STORAGE_KEY);
      const prev: LockState = raw ? (JSON.parse(raw) as LockState) : { failures: 0, lockedUntil: 0 };
      const failures = prev.lockedUntil > Date.now() ? prev.failures : prev.failures + 1;
      const lockedUntil = failures >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
      localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify({ failures, lockedUntil }));
    } catch {
      // Ignore storage errors
    }
  }

  private clearFailures(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(LOCK_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  private persistSession(session: StoredSession): void {
    this.sessionSignal.set(session);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Free legacy heavy image cache if localStorage was full, then retry saving auth session
      try {
        localStorage.removeItem('thedocoo_custom_products_v1');
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  private loadSession(): StoredSession | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredSession;
      if (!parsed.accessToken || parsed.accessToken.split('.').length !== 3) {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
