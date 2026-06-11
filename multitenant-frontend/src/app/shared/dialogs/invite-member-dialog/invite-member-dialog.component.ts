import { Component, inject, Input, Output, EventEmitter, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

import { forkJoin, of } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import type { AuthUser, ProjectMember, ProjectRole } from '../../../core/types/domain.types';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

const ROLE_OPTIONS: { label: string; value: ProjectRole }[] = [
  { label: 'Project Manager', value: 'PM' },
  { label: 'Product Owner', value: 'PO' },
  { label: 'Developer', value: 'DEVELOPER' },
  { label: 'Viewer', value: 'VIEWER' },
];

interface BackendUserRecord {
  id: number;
  username: string;
  email: string;
  roles: string;
  enabled: boolean;
  createdAt: string;
  nombre?: string;
}

interface PendingUser {
  userId: string;
  email: string;
  fullName: string;
  role: ProjectRole;
}

function mapGlobalRole(roles: string): AuthUser['globalRole'] {
  if (roles.includes('SUPER_ADMIN')) return 'SUPER_ADMIN';
  if (roles.includes('ADMIN_EMPRESA') || roles.includes('ADMIN')) return 'ADMIN_EMPRESA';
  if (roles.includes('AGENTE')) return 'AGENTE';
  return 'USUARIO_FINAL';
}

@Component({
  selector: 'app-invite-member-dialog',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (visible) {
      <div class="modal-overlay" (click)="reset(); onCancel.emit()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <!-- Header -->
          <div class="modal-header">
            <h2 class="modal-title">Invitar Miembros</h2>
            <button class="modal-close" (click)="reset(); onCancel.emit()">&times;</button>
          </div>

          <!-- Body -->
          <div class="modal-body">
            <label class="field-label">Agrega miembros con @ o escribiendo el nombre</label>

            <!-- Pending members list -->
            @if (pendingMembers().length > 0) {
              <div class="pending-list">
                @for (user of pendingMembers(); track user.userId) {
                  <div class="pending-row">
                    <span class="pending-avatar">{{ user.fullName[0] }}</span>
                    <strong class="pending-name">{{ user.fullName }}</strong>
                    <span class="pending-email">{{ user.email }}</span>
                    <select
                      [(ngModel)]="user.role"
                      class="role-select-sm"
                      (ngModelChange)="onRoleChange(user.userId, $event)"
                    >
                      @for (opt of ROLE_OPTIONS; track opt.value) {
                        <option [value]="opt.value">{{ opt.label }}</option>
                      }
                    </select>
                    <button class="remove-btn" (click)="removePending(user.userId)" title="Quitar">
                      <i class="pi pi-times"></i>
                    </button>
                  </div>
                }
              </div>
            }

            <!-- Search input with autocomplete -->
            <div class="search-wrapper" [class.has-items]="pendingMembers().length > 0">
              <span class="at-prefix">@</span>
              <input
                type="text"
                [ngModel]="searchInput()"
                (ngModelChange)="onSearchChange($event)"
                placeholder="buscar por nombre o email…"
                class="search-input"
                autofocus
              />
            </div>
            @if (showSuggestions()) {
              <div class="suggestions">
                @for (user of filteredUsers(); track user.userId) {
                  <div
                    class="suggestion-row"
                    (click)="addPending(user)"
                  >
                    <span class="suggestion-avatar">{{ user.fullName[0] }}</span>
                    <div class="suggestion-info">
                      <span class="suggestion-name">{{ user.fullName }}</span>
                      <span class="suggestion-email">{{ user.email }}</span>
                    </div>
                  </div>
                }
                @if (filteredUsers().length === 0) {
                  <div class="no-results">No se encontraron usuarios de la empresa</div>
                }
              </div>
            }

            @if (inviteResults(); as results) {
              <div class="results-list">
                @for (r of results; track r.userId) {
                  <div class="result-row" [class.success]="r.success" [class.error]="!r.success">
                    <span>{{ r.fullName }} ({{ r.email }})</span>
                    <span class="result-status">{{ r.success ? '✓ Agregado' : '✗ ' + r.error }}</span>
                  </div>
                }
              </div>
              @if (showWhatsApp() && inviteSuccesses().length > 0) {
                <button class="btn-whatsapp" (click)="shareWhatsApp()">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  Invitar por WhatsApp
                </button>
              }
            }
          </div>

          <!-- Footer -->
          <div class="modal-footer">
            <button class="btn-secondary" (click)="reset(); onCancel.emit()">Cerrar</button>
            <button
              class="btn-primary"
              [disabled]="pendingMembers().length === 0 || isSending()"
              (click)="confirm()"
            >
              @if (isSending()) {
                <span class="spinner"></span>
                Enviando…
              } @else {
                Invitar ({{ pendingMembers().length }})
              }
            </button>
          </div>
        </div>
      </div>
    }

    @if (toastMsg(); as t) {
      <div class="toast" [class.toast-success]="t.type === 'success'" [class.toast-error]="t.type === 'error'">
        {{ t.message }}
      </div>
    }
  `,
  styles: [`
    .modal-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 1000;
      display: flex; align-items: center; justify-content: center;
    }
    .modal-card {
      background: var(--surface-card); border-radius: 12px; width: 680px;
      max-width: calc(100vw - 2rem); max-height: 85vh; display: flex; flex-direction: column;
      box-shadow: 0 20px 60px rgba(0,0,0,0.15); overflow: hidden;
    }
    @media (max-width: 720px) {
      .modal-card { width: calc(100vw - 2rem); }
    }
    .modal-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--surface-card-border);
    }
    .modal-title { font-size: 1.125rem; font-weight: 700; color: var(--neutral-700); margin: 0; }
    .modal-close {
      background: none; border: none; font-size: 1.5rem; color: var(--neutral-500);
      cursor: pointer; padding: 0; line-height: 1;
    }
    .modal-close:hover { color: var(--neutral-700); }
    .modal-body {
      padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem;
      overflow-y: auto; flex: 1;
    }
    .field-label { font-size: 0.8125rem; font-weight: 600; color: #565557; }

    .pending-list {
      display: flex; flex-direction: column; gap: 0.5rem;
      max-height: 320px; overflow-y: auto; padding-bottom: 0.5rem;
    }
    .pending-row {
      display: flex; align-items: center; gap: 0.5rem;
      padding: 0.625rem 0.75rem;
      background: var(--surface-card);
      border: 1px solid var(--surface-card-border);
      border-radius: 8px;
    }
    .pending-avatar {
      width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center;
      justify-content: center; font-size: 0.75rem; font-weight: 700; flex-shrink: 0;
      background: var(--brand-primary-light); color: var(--brand-primary);
    }
    .pending-name {
      font-size: 0.8125rem; font-weight: 600; color: var(--neutral-700);
      flex-shrink: 0; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .pending-email {
      font-size: 0.75rem; color: var(--neutral-500);
      flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .role-select-sm {
      padding: 0.25rem 0.5rem; border-radius: 6px; font-size: 0.75rem;
      border: 1px solid var(--surface-card-border); background: var(--surface-card);
      color: var(--neutral-700); outline: none; max-width: 120px; flex-shrink: 0;
    }
    .remove-btn {
      background: none; border: none; cursor: pointer; color: var(--neutral-400);
      padding: 0.25rem; font-size: 0.875rem; line-height: 1; flex-shrink: 0;
    }
    .remove-btn:hover { color: var(--brand-error); }

    .search-wrapper {
      display: flex; align-items: center;
      border: 1px solid var(--surface-card-border);
      border-radius: 8px; padding: 0 0.75rem;
      background: var(--surface-card);
    }
    .search-wrapper:focus-within { border-color: var(--brand-primary); }
    .search-wrapper.has-items { margin-top: 0.25rem; }
    .at-prefix {
      font-size: 0.875rem; color: var(--neutral-500); font-weight: 600;
      margin-right: 0.25rem;
    }
    .search-input {
      flex: 1; padding: 0.625rem 0; border: none; font-size: 0.875rem;
      background: transparent; color: var(--neutral-700); outline: none;
    }
    .suggestions {
      background: var(--surface-card); border: 1px solid var(--surface-card-border);
      border-radius: 8px; max-height: 200px; overflow-y: auto;
      box-shadow: 0 8px 24px rgba(0,0,0,0.1); margin-top: 4px;
    }
    .suggestion-row {
      display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 0.75rem;
      min-height: 56px; cursor: pointer; transition: background 0.1s;
    }
    .suggestion-row:hover { background: #F3EEFF; }
    .suggestion-avatar {
      width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center;
      justify-content: center; font-size: 0.75rem; font-weight: 700; flex-shrink: 0;
      background: var(--brand-primary-light); color: var(--brand-primary);
    }
    .suggestion-info { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .suggestion-name { font-size: 0.875rem; font-weight: 500; color: var(--neutral-700); }
    .suggestion-email { font-size: 0.75rem; color: var(--neutral-500); }
    .no-results { padding: 1rem; text-align: center; font-size: 0.875rem; color: var(--neutral-500); }

    .results-list {
      display: flex; flex-direction: column; gap: 0.25rem;
      padding: 0.5rem; border-radius: 8px;
      background: var(--surface-ground);
    }
    .result-row {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 0.8125rem; padding: 0.375rem 0.5rem;
    }
    .result-row.success { color: var(--brand-success); }
    .result-row.error { color: var(--brand-error); }
    .result-status { font-weight: 600; flex-shrink: 0; margin-left: 0.5rem; }

    .modal-footer {
      display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem;
      padding: 1rem 1.5rem; border-top: 1px solid var(--surface-card-border);
    }
    .btn-primary {
      padding: 0.5rem 1.25rem; border-radius: 8px; font-size: 0.875rem; font-weight: 600;
      background: var(--brand-primary); color: white; border: none; cursor: pointer;
    }
    .btn-primary:disabled { opacity: 0.5; cursor: default; }
    .btn-secondary {
      padding: 0.5rem 1.25rem; border-radius: 8px; font-size: 0.875rem; font-weight: 600;
      background: transparent; color: var(--neutral-600); border: 1px solid var(--surface-card-border);
      cursor: pointer;
    }
    .btn-secondary:hover { background: var(--sidebar-hover); }
    .spinner {
      display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3);
      border-top-color: white; border-radius: 50%; animation: spin 0.6s linear infinite;
      vertical-align: middle; margin-right: 4px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .toast {
      position: fixed; bottom: 1.5rem; right: 1.5rem; z-index: 2000;
      padding: 0.75rem 1.25rem; border-radius: 8px; font-size: 0.875rem; font-weight: 500;
      color: white; box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .toast-success { background: var(--brand-success); }
    .toast-error { background: var(--brand-error); }
    .btn-whatsapp {
      display: inline-flex; align-items: center; gap: 0.5rem;
      padding: 0.5rem 1rem; border-radius: 8px; font-size: 0.8125rem; font-weight: 600;
      background: #25D366; color: white; border: none; cursor: pointer;
      align-self: flex-start;
    }
    .btn-whatsapp:hover { background: #1DA851; }
  `]
})
export class InviteMemberDialogComponent {
  private readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  private readonly visibleSig = signal(false);
  @Input() set visible(v: boolean) {
    this.visibleSig.set(v);
    if (v) this.loadUsers();
  }
  get visible(): boolean { return this.visibleSig(); }
  @Input({ required: true }) projectId = '';
  @Input() projectName = '';
  @Output() onCancel = new EventEmitter<void>();
  @Output() memberInvited = new EventEmitter<ProjectMember>();

  private readonly existingMemberIdsSig = signal<string[]>([]);
  @Input() set existingMemberIds(v: string[]) { this.existingMemberIdsSig.set(v); }
  get existingMemberIds(): string[] { return this.existingMemberIdsSig(); }

  readonly searchInput = signal('');
  readonly pendingMembers = signal<PendingUser[]>([]);
  readonly isSending = signal(false);
  readonly loadingUsers = signal(false);
  readonly toastMsg = signal<{ type: string; message: string } | null>(null);
  readonly inviteResults = signal<{ userId: string; fullName: string; email: string; success: boolean; error?: string }[] | null>(null);
  readonly inviteSuccesses = computed(() => (this.inviteResults() ?? []).filter(r => r.success));
  readonly showWhatsApp = signal(false);
  readonly tenantUsers = signal<{ userId: string; email: string; fullName: string; globalRole: AuthUser['globalRole'] }[]>([]);

  readonly ROLE_OPTIONS = ROLE_OPTIONS;

  private loadUsers(): void {
    this.loadingUsers.set(true);
    const headers = new HttpHeaders().set('X-Tenant-ID', this.auth.currentUser()?.tenantId ?? '');
    this.http.get<BackendUserRecord[]>(`${this.baseUrl}/api/v1/admin/users`, { headers }).subscribe({
      next: (users) => {
        this.tenantUsers.set(
          users
            .filter(u => mapGlobalRole(u.roles) !== 'SUPER_ADMIN')
            .map(u => ({
              userId: u.username,
              email: u.email,
              fullName: u.nombre ?? u.username,
              globalRole: mapGlobalRole(u.roles),
            }))
        );
        this.loadingUsers.set(false);
      },
      error: (err) => {
        console.error('loadUsers failed:', err);
        this.loadingUsers.set(false);
        this.toastMsg.set({ type: 'error', message: 'Error al cargar usuarios de la empresa' });
        setTimeout(() => this.toastMsg.set(null), 5000);
      },
    });
  }

  readonly filteredUsers = computed(() => {
    const raw = this.searchInput();
    const existing = this.existingMemberIds;
    const pendingIds = new Set(this.pendingMembers().map(p => p.userId));
    const allUsers = this.tenantUsers();
    const term = raw.toLowerCase().trim();
    if (!term) return allUsers.filter(u => !existing.includes(u.userId) && !pendingIds.has(u.userId));
    return allUsers.filter(u => {
      if (existing.includes(u.userId) || pendingIds.has(u.userId)) return false;
      return (
        u.fullName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term)
      );
    });
  });

  readonly showSuggestions = computed(() => {
    const raw = this.searchInput();
    return raw.length >= 1;
  });

  onSearchChange(value: string): void {
    this.searchInput.set(value);
  }

  addPending(user: { userId: string; email: string; fullName: string }): void {
    if (this.pendingMembers().some(p => p.userId === user.userId)) return;
    this.pendingMembers.update(list => [
      ...list,
      { userId: user.userId, email: user.email, fullName: user.fullName, role: 'DEVELOPER' },
    ]);
    this.searchInput.set('');
  }

  removePending(userId: string): void {
    this.pendingMembers.update(list => list.filter(p => p.userId !== userId));
  }

  onRoleChange(userId: string, newRole: ProjectRole): void {
    this.pendingMembers.update(list =>
      list.map(p => p.userId === userId ? { ...p, role: newRole } : p)
    );
  }

  confirm(): void {
    const pending = this.pendingMembers();
    if (pending.length === 0) return;

    this.isSending.set(true);
    this.inviteResults.set(null);
    this.showWhatsApp.set(false);

    const requests = pending.map(user => {
      const url = `${this.baseUrl}/api/v1/projects/${this.projectId}/members`;
      const body = { userId: user.userId, role: user.role };
      return this.http.post<any>(url, body).pipe(
        timeout(15000),
        catchError(err => {
          const msg = err?.error?.message || err?.message || 'Error de conexión';
          return of({ error: true, message: msg });
        }),
      );
    });

    forkJoin(requests).subscribe({
      next: (responses) => {
        const results: { userId: string; fullName: string; email: string; success: boolean; error?: string }[] = [];
        let successCount = 0;

        responses.forEach((resp, idx) => {
          const user = pending[idx];
          if (resp?.error) {
            results.push({ userId: user.userId, fullName: user.fullName, email: user.email, success: false, error: resp.message });
          } else {
            results.push({ userId: user.userId, fullName: user.fullName, email: user.email, success: true });
            successCount++;
            const newMember: ProjectMember = {
              projectId: this.projectId,
              userId: user.userId,
              tenantId: this.auth.currentUser()?.tenantId ?? '',
              projectRole: user.role,
              joinedAt: new Date().toISOString(),
              userName: user.fullName,
              userEmail: user.email,
            };
            this.memberInvited.emit(newMember);
          }
        });

        this.inviteResults.set(results);
        this.isSending.set(false);

        if (successCount > 0) {
          this.showWhatsApp.set(true);
          this.toastMsg.set({ type: 'success', message: `${successCount} miembro(s) agregado(s) correctamente. Se recomienda notificarles por correo o WhatsApp.` });
        }
        const failed = results.filter(r => !r.success).length;
        if (failed > 0) {
          this.toastMsg.set({ type: 'error', message: `${successCount} exitoso(s), ${failed} fallido(s)` });
        }
        setTimeout(() => this.toastMsg.set(null), 8000);

        this.pendingMembers.set([]);
      },
      error: () => {
        this.isSending.set(false);
        this.toastMsg.set({ type: 'error', message: 'Error al enviar invitaciones' });
        setTimeout(() => this.toastMsg.set(null), 5000);
      },
    });
  }

  shareWhatsApp(): void {
    const names = this.inviteSuccesses().map(r => r.fullName).join(', ');
    const text = encodeURIComponent(
      `Hola ${names}, has sido invitado al proyecto "${this.projectName || 'Sin nombre'}" en TSX. ¡Bienvenido!`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  reset(): void {
    this.searchInput.set('');
    this.pendingMembers.set([]);
    this.isSending.set(false);
    this.inviteResults.set(null);
    this.showWhatsApp.set(false);
  }
}
