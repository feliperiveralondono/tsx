import { Injectable, signal, computed, inject, effect } from '@angular/core';
import type { AuthUser, GlobalRole, ProjectRole } from '../types/domain.types';
import { getProjectRoleFromMocks } from '../mocks/mock-data';
import { permissions } from '../utils/permissions';
import { AuthService as OldAuthService } from '../../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _currentUser = signal<AuthUser | null>(null);
  private readonly _projectRoles = signal<Map<string, ProjectRole>>(new Map());

  private readonly oldAuth = inject(OldAuthService);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);
  readonly globalRole = computed(() => this._currentUser()?.globalRole ?? null);

  constructor() {
    // Sync from old auth: initial load from localStorage
    const oldUser = this.oldAuth.user();
    if (oldUser) {
      this._currentUser.set(this.mapOldUser(oldUser));
    }
  }

  // Reactively sync whenever old auth's user signal changes (e.g. login/logout)
  private readonly _syncEffect = effect((onCleanup) => {
    const oldUser = this.oldAuth.user();
    const timer = setTimeout(() => {
      if (oldUser) {
        this._currentUser.set(this.mapOldUser(oldUser));
      } else {
        this._currentUser.set(null);
      }
    });
    onCleanup(() => clearTimeout(timer));
  });

  private mapRolesToGlobal(roles: string[]): GlobalRole {
    if (roles.includes('SUPER_ADMIN')) return 'SUPER_ADMIN';
    if (roles.includes('ADMIN_EMPRESA') || roles.includes('ADMIN')) return 'ADMIN_EMPRESA';
    if (roles.includes('PM')) return 'PM';
    if (roles.includes('AGENTE')) return 'AGENTE';
    return 'USUARIO_FINAL';
  }

  private mapOldUser(u: { token: string; username: string; tenantId: string; roles: string[] }): AuthUser {
    return {
      userId: u.username,
      email: u.username,
      fullName: u.username,
      tenantId: u.tenantId,
      globalRole: this.mapRolesToGlobal(u.roles),
    };
  }

  readonly canCreateProject = computed(() => {
    const user = this._currentUser();
    return user !== null && permissions.canCreateProject(user.globalRole);
  });

  login(user: AuthUser): void {
    this._currentUser.set(user);
    const projectRoles = new Map<string, ProjectRole>();
    this._projectRoles.set(projectRoles);
  }

  logout(): void {
    this._currentUser.set(null);
    this._projectRoles.set(new Map());
  }

  switchUser(user: AuthUser): void {
    this._currentUser.set(user);
  }

  getProjectRole(projectId: string): ProjectRole | null {
    const user = this._currentUser();
    if (!user) return null;
    const cached = this._projectRoles().get(projectId);
    if (cached) return cached;
    const fromMock = getProjectRoleFromMocks(user.userId, projectId);
    if (fromMock) {
      this._projectRoles().set(projectId, fromMock);
    }
    return fromMock;
  }

  setProjectRole(projectId: string, role: ProjectRole): void {
    this._projectRoles().set(projectId, role);
  }

  getCurrentUserOrThrow(): AuthUser {
    const user = this._currentUser();
    if (!user) {
      throw new Error('No hay usuario autenticado');
    }
    return user;
  }
}
