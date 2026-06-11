import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface AuthUser {
  token: string;
  username: string;
  tenantId: string;
  roles: string[];
}

export interface LoginRequest {
  username: string;
  password: string;
  tenantAlias: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userSignal = signal<AuthUser | null>(null);
  private readonly tokenSignal = signal<string | null>(null);

  readonly user = this.userSignal.asReadonly();
  readonly token = this.tokenSignal.asReadonly();

  readonly isLoggedIn = computed(() => this.userSignal() !== null);
  readonly isSuperAdmin = computed(() => this.userSignal()?.roles.includes('SUPER_ADMIN') ?? false);
  readonly isUser = computed(() => {
    const roles = this.userSignal()?.roles ?? [];
    return roles.includes('USER') && !roles.includes('SUPER_ADMIN') && !roles.includes('ADMIN_EMPRESA') && !roles.includes('ADMIN') && !roles.includes('AGENTE');
  });
  readonly isAdmin = computed(() => (this.userSignal()?.roles.includes('ADMIN_EMPRESA') || this.userSignal()?.roles.includes('ADMIN')) ?? false);
  readonly isAgent = computed(() => this.userSignal()?.roles.includes('AGENTE') ?? false);
  readonly userTenant = computed(() => this.userSignal()?.tenantId ?? null);

  constructor(private http: HttpClient) {
    const stored = localStorage.getItem('authUser');
    if (stored) {
      try {
        const user: AuthUser = JSON.parse(stored);
        this.userSignal.set(user);
        this.tokenSignal.set(user.token);
        sessionStorage.setItem('currentTenantId', user.tenantId);
      } catch {
        localStorage.removeItem('authUser');
      }
    }
  }

  login(credentials: LoginRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>('/auth/login', credentials).pipe(
      tap(user => {
        this.userSignal.set(user);
        this.tokenSignal.set(user.token);
        localStorage.setItem('authUser', JSON.stringify(user));
        sessionStorage.setItem('currentTenantId', user.tenantId);
      })
    );
  }

  logout(): void {
    this.userSignal.set(null);
    this.tokenSignal.set(null);
    localStorage.removeItem('authUser');
    localStorage.removeItem('tenantId');
    sessionStorage.removeItem('currentTenantId');
  }

  forgotPassword(tenantAlias: string, email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>('/api/v1/auth/forgot-password', { tenantAlias, email });
  }

  resetPassword(token: string, password: string): Observable<void> {
    return this.http.patch<void>('/api/v1/auth/reset-password', { token, password });
  }
}
