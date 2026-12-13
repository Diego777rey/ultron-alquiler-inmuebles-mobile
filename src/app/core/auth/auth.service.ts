import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { API_CONFIG } from '../../config/api.config';
import { LoginRequest, LoginResponse, Role, Permiso, normalizeLoginCredentials } from './auth.models';

const LEGACY_SESSION_KEYS = [
  'ultron-alquiler-mobile-token',
  'ultron-alquiler-mobile-username',
  'ultron-alquiler-mobile-roles',
];

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private token: string | null = null;

  readonly isAuthenticated = signal(false);
  readonly currentUsername = signal('');
  private readonly userRoles = signal<Role[]>([]);

  readonly userPermissions = computed(() => {
    const allPermisos: Permiso[] = [];
    for (const role of this.userRoles()) {
      for (const permiso of role.permisos ?? []) {
        if (!allPermisos.some((p) => p.id === permiso.id)) {
          allPermisos.push(permiso);
        }
      }
    }
    return allPermisos;
  });

  constructor() {
    this.purgeStoredSession();
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    const payload = normalizeLoginCredentials(credentials);

    return this.http.post<LoginResponse>(API_CONFIG.authLoginEndpoint, payload).pipe(
      tap((response) => {
        if (response?.token) {
          this.token = response.token;
          this.currentUsername.set(response.username?.trim() || this.usernameFromToken(response.token));
          this.userRoles.set(response.roles ?? []);
          this.isAuthenticated.set(true);
        }
      }),
    );
  }

  logout(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  clearSession(): void {
    this.token = null;
    this.currentUsername.set('');
    this.userRoles.set([]);
    this.isAuthenticated.set(false);
    this.purgeStoredSession();
  }

  getToken(): string | null {
    return this.token;
  }

  hasPermission(modulo: string, accion: string = 'VER'): boolean {
    return this.userPermissions().some((p) => p.modulo === modulo && p.accion === accion);
  }

  private usernameFromToken(token: string | null): string {
    if (!token) {
      return '';
    }
    try {
      const payloadPart = token.split('.')[1];
      if (!payloadPart) {
        return '';
      }
      const json = atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(json) as { sub?: string; username?: string };
      return (payload.sub || payload.username || '').trim();
    } catch {
      return '';
    }
  }

  private purgeStoredSession(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    for (const key of LEGACY_SESSION_KEYS) {
      localStorage.removeItem(key);
    }
  }
}
