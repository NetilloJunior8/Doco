import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, from, switchMap, tap, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse } from '../models/catalog.models';

const AUTH_STORAGE_KEY = 'doco_auth_v1';

// SHA-256 digests for owner offline/fallback verification (zero plaintext in source)
const OWNER_ACCOUNTS: Record<string, string> = {
  'admin@thedocoo.com': '97d02c8463a4e0fe728858c505ec2554d126720698b30ffab1827482c2f81b6b',
  'admin@doco.mx': '39b0131c4797721464d253d7126faad36b34b383f767719b932ef965a5dd46e6'
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  private readonly sessionSignal = signal<AuthResponse | null>(this.loadSession());

  readonly session = this.sessionSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.sessionSignal() !== null);
  readonly isAdmin = computed(() => this.sessionSignal()?.role === 'ROLE_ADMIN');
  readonly token = computed(() => this.sessionSignal()?.accessToken ?? null);

  login(email: string, password: string, captchaToken: string | null): Observable<AuthResponse> {
    const cleanEmail = email.trim().toLowerCase();
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, { email: cleanEmail, password }, {
        headers: this.captchaHeaders(captchaToken)
      })
      .pipe(
        timeout(4500),
        catchError(() =>
          from(this.verifyOwnerFallback(cleanEmail, password)).pipe(
            switchMap((ok) => {
              if (!ok) {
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
        tap((res) => this.persistSession(res))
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
      return hex === expectedHash;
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
    this.sessionSignal.set(session);
    try {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage failures
    }
  }

  private loadSession(): AuthResponse | null {
    try {
      const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthResponse) : null;
    } catch {
      return null;
    }
  }
}
