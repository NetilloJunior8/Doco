import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, from, retry, switchMap, tap, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse } from '../models/catalog.models';

const AUTH_STORAGE_KEY = 'doco_auth_v1';
const LOCK_STORAGE_KEY = 'thedocoo_auth_lock_v1';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

// SHA-256 digests for owner offline/fallback verification (zero plaintext in source)
const OWNER_ACCOUNTS: Record<string, string> = {
  'admin@thedocoo.com': '97d02c8463a4e0fe728858c505ec2554d126720698b30ffab1827482c2f81b6b',
  'admin@doco.mx': '39b0131c4797721464d253d7126faad36b34b383f767719b932ef965a5dd46e6'
};

interface StoredSession extends AuthResponse {
  expiresAt?: number;
}

interface LockState {
  failures: number;
  lockedUntil: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  private readonly sessionSignal = signal<StoredSession | null>(this.loadSession());

  readonly session = this.sessionSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.sessionSignal() !== null);
  readonly isAdmin = computed(() => this.sessionSignal()?.role === 'ROLE_ADMIN');
  readonly token = computed(() => this.sessionSignal()?.accessToken ?? null);
  readonly isServerAuthenticated = computed(() => {
    const t = this.sessionSignal()?.accessToken;
    return !!t && !t.startsWith('owner-session-') && !t.startsWith('thedocoo-owner-');
  });

  login(email: string, password: string, captchaToken: string | null): Observable<AuthResponse> {
    const lockRemainingMs = this.getLockRemainingMs();
    if (lockRemainingMs > 0) {
      const mins = Math.ceil(lockRemainingMs / 60000);
      return throwError(
        () => new Error(`Demasiados intentos fallidos. Espera ${mins} min para volver a intentar.`)
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, { email: cleanEmail, password }, {
        headers: this.captchaHeaders(captchaToken)
      })
      .pipe(
        timeout(25000),
        retry({ count: 1, delay: 1500 }),
        catchError(() =>
          from(this.verifyOwnerFallback(cleanEmail, password)).pipe(
            switchMap((ok) => {
              if (!ok) {
                this.recordFailure();
                return throwError(() => new Error('Acceso denegado. Solo el dueño puede iniciar sesión.'));
              }
              const fallbackRes: AuthResponse = {
                accessToken: `owner-session-${Date.now()}`,
                tokenType: 'Bearer',
                expiresInMs: 86400000,
                fullName: 'Dueño Thedocoo',
                email: cleanEmail,
                role: 'ROLE_ADMIN'
              };
              return from(Promise.resolve(fallbackRes));
            })
          )
        ),
        tap((res) => {
          this.clearFailures();
          this.persistSession(res);
        })
      );
  }

  logout(): void {
    this.sessionSignal.set(null);
    try {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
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
      const failures = (prev.lockedUntil > Date.now() ? prev.failures : prev.failures + 1);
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

  private async verifyOwnerFallback(email: string, password: string): Promise<boolean> {
    const expectedHash = OWNER_ACCOUNTS[email];
    if (!expectedHash || typeof crypto === 'undefined' || !crypto.subtle) {
      return false;
    }
    try {
      const data = new TextEncoder().encode(password);
      const digest = await crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      // Constant-time string comparison
      if (hex.length !== expectedHash.length) return false;
      let diff = 0;
      for (let i = 0; i < hex.length; i++) {
        diff |= hex.charCodeAt(i) ^ expectedHash.charCodeAt(i);
      }
      return diff === 0;
    } catch {
      return false;
    }
  }

  private captchaHeaders(captchaToken: string | null): HttpHeaders {
    let headers = new HttpHeaders();
    if (captchaToken) {
      headers = headers.set('X-Captcha-Token', captchaToken);
    }
    return headers;
  }

  private persistSession(session: AuthResponse): void {
    const stored: StoredSession = {
      ...session,
      expiresAt: Date.now() + (session.expiresInMs || 86400000)
    };
    this.sessionSignal.set(stored);
    try {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // Ignore storage failures
    }
  }

  private loadSession(): StoredSession | null {
    try {
      const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredSession;
      if (parsed.expiresAt && parsed.expiresAt < Date.now()) {
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
