import { Component, inject, input, output, signal, computed, DestroyRef, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import type { ProjectTask, ProjectMember, AuthUser } from '../../../core/types/domain.types';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { MOCK_USERS_BY_TENANT } from '../../../core/mocks/mock-users';

interface CompanyUser {
  userId: string;
  email: string;
  fullName: string;
  isMember: boolean;
  currentRole: string;
}

interface BackendUserRecord {
  id: number;
  username: string;
  email: string;
  roles: string;
  enabled: boolean;
  createdAt: string;
}

function mapGlobalRole(roles: string): AuthUser['globalRole'] {
  if (roles.includes('SUPER_ADMIN')) return 'SUPER_ADMIN';
  if (roles.includes('ADMIN_EMPRESA') || roles.includes('ADMIN')) return 'ADMIN_EMPRESA';
  if (roles.includes('AGENTE')) return 'AGENTE';
  return 'USUARIO_FINAL';
}

@Component({
  selector: 'app-assign-task-dialog',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (visible()) {
      <div class="modal-overlay" (click)="cancel()">
        <div class="modal-card" (click)="$event.stopPropagation()" style="max-width:460px;">
          <div class="flex items-center justify-between px-6 py-4 border-b" style="border-color:var(--surface-card-border);">
            <h2 class="text-base font-bold truncate" style="color:var(--neutral-700);">Asignar tarea</h2>
            <button (click)="cancel()" class="text-xl leading-none font-bold" style="background:transparent;border:none;color:var(--neutral-400);cursor:pointer;">&times;</button>
          </div>

          <div class="p-6">
            <div class="flex flex-col gap-1.5 mb-4">
              <label class="text-sm font-semibold" style="color:var(--neutral-600);">Buscar persona</label>
              <input
                type="text"
                [(ngModel)]="searchTerm"
                placeholder="Nombre o correo…"
                class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
              />
            </div>

            <div class="flex flex-col gap-1 user-list">
              @if (loading()) {
                <div class="text-sm py-4 text-center" style="color:var(--neutral-400);">Cargando personas…</div>
              }
              <!-- Sin asignar option -->
              <button (click)="select(null)"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-left transition-all hover:opacity-80"
                [style.background]="selectedUserId() === null ? 'var(--brand-primary-light)' : 'transparent'"
                [style.color]="selectedUserId() === null ? 'var(--brand-primary)' : 'var(--neutral-700)'"
                style="border:none;cursor:pointer;">
                <span class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style="background:var(--surface-card-border);color:var(--neutral-500);">—</span>
                <span>Sin asignar</span>
                @if (selectedUserId() === null) {
                  <span class="ml-auto text-xs font-bold" style="color:var(--brand-primary);">✓</span>
                }
              </button>
              @for (u of filteredUsers(); track u.userId) {
                <button (click)="select(u.userId)"
                  class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-left transition-all hover:opacity-80"
                  [style.background]="u.userId === selectedUserId() ? 'var(--brand-primary-light)' : 'transparent'"
                  [style.color]="u.userId === selectedUserId() ? 'var(--brand-primary)' : 'var(--neutral-700)'"
                  style="border:none;cursor:pointer;">
                  <span class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style="background:var(--surface-card-border);color:var(--neutral-500);">{{ u.fullName[0]?.toUpperCase() }}</span>
                  <div class="flex-1 min-w-0">
                    <div class="text-sm truncate">{{ u.fullName }}</div>
                    <div class="text-xs truncate" style="color:var(--neutral-400);">{{ u.email }}</div>
                  </div>
                  @if (!u.isMember) {
                    <span class="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0" style="background:rgba(255,179,0,0.15);color:var(--brand-warning);">Agregar</span>
                  }
                  @if (u.userId === selectedUserId()) {
                    <span class="ml-1 text-xs font-bold flex-shrink-0" style="color:var(--brand-primary);">✓</span>
                  }
                </button>
              }
              @if (!loading() && filteredUsers().length === 0) {
                <div class="text-sm py-4 text-center" style="color:var(--neutral-400);">Sin resultados</div>
              }
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 px-6 py-4 border-t" style="border-color:var(--surface-card-border);">
            <button (click)="cancel()"
              class="px-4 py-2 text-xs font-semibold rounded-lg transition-all hover:opacity-80"
              style="background:transparent;color:var(--neutral-500);border:1px solid var(--neutral-300);cursor:pointer;">Cancelar</button>
            <button (click)="confirm()"
              class="px-4 py-2 text-xs font-semibold rounded-lg transition-all hover:opacity-90"
              style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">Asignar</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-overlay {
      position: fixed; inset: 0; z-index: 1000;
      background: rgba(0,0,0,0.4);
      display: flex; align-items: center; justify-content: center;
      padding: 1rem;
    }
    .modal-card {
      background: #fff; border-radius: 12px;
      width: 100%; box-shadow: 0 20px 60px rgba(0,0,0,0.15);
      animation: fadeIn 0.15s ease-out;
      max-height: 90vh;
      display: flex; flex-direction: column;
    }
    .modal-card .user-list {
      flex: 1; overflow-y: auto; min-height: 0;
    }
    @media (max-width: 640px) {
      .modal-overlay { padding: 0.5rem; align-items: flex-end; }
      .modal-card { border-radius: 12px 12px 0 0; max-height: 85vh; }
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class AssignTaskDialogComponent {
  readonly visible = input(false);
  readonly task = input<ProjectTask | null>(null);
  readonly onCancel = output<void>();
  readonly onAssigned = output<string>();

  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly baseUrl = environment.apiUrl;

  readonly searchTerm = signal('');
  readonly selectedUserId = signal<string | null>(null);
  readonly projectMembers = signal<ProjectMember[]>([]);
  readonly companyUsers = signal<CompanyUser[]>([]);
  readonly loading = signal(false);

  constructor() {
    effect((onCleanup) => {
      const t = this.task();
      const vis = this.visible();
      const timer = setTimeout(() => {
        if (t?.projectId && vis) {
          this.loading.set(true);
          this.selectedUserId.set(t.assigneeId || null);
          this.api.getProjectMembers(t.projectId).pipe(
            catchError(() => of([] as ProjectMember[])),
            takeUntilDestroyed(this.destroyRef),
          ).subscribe(members => {
            this.projectMembers.set(members);
            this.loadCompanyUsers(t.projectId!, members);
          });
        }
        if (!vis) {
          this.projectMembers.set([]);
          this.companyUsers.set([]);
          this.searchTerm.set('');
          this.selectedUserId.set(null);
        }
      });
      onCleanup(() => clearTimeout(timer));
    });
  }

  private loadCompanyUsers(projectId: string, members: ProjectMember[]): void {
    const memberIds = new Set(members.map(m => m.userId));
    const tenantId = this.auth.currentUser()?.tenantId;

    if (tenantId && MOCK_USERS_BY_TENANT[tenantId]) {
      const users = MOCK_USERS_BY_TENANT[tenantId]
        .filter(u => u.globalRole !== 'SUPER_ADMIN')
        .map(u => ({
          userId: u.userId,
          email: u.email,
          fullName: u.fullName,
          isMember: memberIds.has(u.userId),
          currentRole: members.find(m => m.userId === u.userId)?.projectRole ?? '',
        }));
      this.companyUsers.set(users);
      this.loading.set(false);
      return;
    }

    this.http.get<BackendUserRecord[]>(`${this.baseUrl}/api/v1/admin/users`).pipe(
      catchError(() => of([])),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(users => {
      const mapped = users
        .filter(u => mapGlobalRole(u.roles) !== 'SUPER_ADMIN')
        .map(u => ({
          userId: u.username,
          email: u.email,
          fullName: u.username,
          isMember: memberIds.has(u.username),
          currentRole: members.find(m => m.userId === u.username)?.projectRole ?? '',
        }));
      this.companyUsers.set(mapped);
      this.loading.set(false);
    });
  }

  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const list = this.companyUsers();
    if (!term) return list;
    return list.filter(u =>
      u.fullName.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term)
    );
  });

  select(userId: string | null): void {
    this.selectedUserId.set(userId);
  }

  confirm(): void {
    const userId = this.selectedUserId();
    if (userId === undefined) return;
    if (userId === null || userId === '') {
      this.onAssigned.emit('');
      this.cancel();
      return;
    }

    const isMember = this.projectMembers().some(m => m.userId === userId);
    if (isMember) {
      this.onAssigned.emit(userId);
      this.cancel();
      return;
    }

    const user = this.companyUsers().find(u => u.userId === userId);
    const projectId = this.task()?.projectId;
    if (!projectId) {
      this.onAssigned.emit(userId);
      this.cancel();
      return;
    }

    this.loading.set(true);
    this.api.addProjectMember(projectId, userId, 'DEVELOPER').pipe(
      timeout(15000),
      catchError(() => of(null)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => {
      this.loading.set(false);
      this.onAssigned.emit(userId);
      this.cancel();
    });
  }

  cancel(): void {
    this.searchTerm.set('');
    this.selectedUserId.set(null);
    this.onCancel.emit();
  }
}
