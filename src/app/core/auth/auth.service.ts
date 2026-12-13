import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { API_CONFIG } from '../../config/api.config';
import { LoginRequest, LoginResponse, Role, Permiso, normalizeLoginCredentials } from './auth.models';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private static readonly TOKEN_KEY = 'ultron-alquiler-mobile-token';
  private static readonly USERNAME_KEY = 'ultron-alquiler-mobile-username';
  private static readonly ROLES_KEY = 'ultron-alquiler-mobile-roles';

  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly isAuthenticated = signal<boolean>(this.hasToken());
  readonly currentUsername = signal<string>(this.readStoredUsername());
  private readonly userRoles = signal<Role[]>(this.readStoredRoles());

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

  login(credentials: LoginRequest): Observable<LoginResponse> {
    const payload = normalizeLoginCredentials(credentials);

    return this.http.post<LoginResponse>(API_CONFIG.authLoginEndpoint, payload).pipe(
      tap((response) => {
        if (response?.token) {
          this.setItem(AuthService.TOKEN_KEY, response.token);
          this.persistUsername(response.username || this.usernameFromToken(response.token));
          this.persistRoles(response.roles || []);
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
    this.removeItem(AuthService.TOKEN_KEY);
    this.removeItem(AuthService.USERNAME_KEY);
    this.removeItem(AuthService.ROLES_KEY);
    this.currentUsername.set('');
    this.userRoles.set([]);
    this.isAuthenticated.set(false);
  }

  getToken(): string | null {
    return this.getItem(AuthService.TOKEN_KEY);
  }

  hasPermission(modulo: string, accion: string = 'VER'): boolean {
    return this.userPermissions().some((p) => p.modulo === modulo && p.accion === accion);
  }

  private hasToken(): boolean {
    return !!this.getToken();
  }

  private persistUsername(username: string | null | undefined): void {
    const normalized = username?.trim() ?? '';
    if (normalized) {
      this.setItem(AuthService.USERNAME_KEY, normalized);
    } else {
      this.removeItem(AuthService.USERNAME_KEY);
    }
    this.currentUsername.set(normalized);
  }

  private readStoredUsername(): string {
    const stored = this.getItem(AuthService.USERNAME_KEY)?.trim();
    if (stored) {
      return stored;
    }
    const fromToken = this.usernameFromToken(this.getToken());
    if (fromToken) {
      this.setItem(AuthService.USERNAME_KEY, fromToken);
    }
    return fromToken;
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

  private persistRoles(roles: Role[]): void {
    this.setItem(AuthService.ROLES_KEY, JSON.stringify(roles));
    this.userRoles.set(roles);
  }

  private readStoredRoles(): Role[] {
    try {
      const stored = this.getItem(AuthService.ROLES_KEY);
      return stored ? (JSON.parse(stored) as Role[]) : [];
    } catch {
      return [];
    }
  }

  private getItem(key: string): string | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    return localStorage.getItem(key);
  }

  private setItem(key: string, value: string): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem(key, value);
  }

  private removeItem(key: string): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.removeItem(key);
  }
}
