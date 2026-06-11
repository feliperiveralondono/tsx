import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AuthService } from '../../../core/services/auth.service';
import { MOCK_TASKS, filterByTenant } from '../../../core/mocks/mock-data';
import type { ProjectTask } from '../../../core/types/domain.types';

@Component({
  selector: 'app-usuario-final-view',
  standalone: true,
  imports: [DatePipe, FormsModule, PageHeaderComponent, StatusBadgeComponent],
  template: `
    <app-page-header title="Mis Solicitudes" subtitle="Solicitudes de soporte" />

    <div class="p-6">
      <div class="rounded-xl p-5 border" style="background:var(--surface-card);border-color:var(--surface-card-border);">
        <h3 class="text-base font-bold m-0 mb-4" style="color:var(--neutral-700);">Mis Solicitudes</h3>

        @if (myRequests().length === 0) {
          <div class="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium" style="background:rgba(59,130,246,0.1);color:#3B82F6;">
            <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            No tienes solicitudes en este momento
          </div>
        } @else {
          <div class="rounded-xl border overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
            <table class="w-full text-sm">
              <thead>
                <tr style="background:var(--surface-card-border);">
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Título</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Estado</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Fecha Creación</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Última Actualización</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (t of myRequests(); track t.id) {
                  <tr class="border-t" style="border-color:var(--surface-card-border);">
                    <td class="px-4 py-3 font-medium" style="color:var(--neutral-700);">{{ t.title }}</td>
                    <td class="px-4 py-3"><app-status-badge [status]="t.status" /></td>
                    <td class="px-4 py-3" style="color:var(--neutral-500);">{{ t.createdAt | date:'d MMM y, HH:mm' }}</td>
                    <td class="px-4 py-3" style="color:var(--neutral-500);">{{ t.updatedAt | date:'d MMM y, HH:mm' }}</td>
                    <td class="px-4 py-3">
                      <button (click)="openCommentDialog(t)"
                        class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-90"
                        style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
                        <span class="flex items-center gap-1">
                          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                          </svg>
                          Comentar
                        </span>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>

    <!-- Comment dialog as modal overlay -->
    @if (commentDialogVisible()) {
      <div class="fixed inset-0 flex items-center justify-center z-50 p-5" style="background:var(--surface-overlay);">
        <div class="w-full max-w-md rounded-2xl p-8 text-center shadow-lg" style="background:var(--surface-card);">
          <h3 class="text-base font-bold mb-4" style="color:var(--neutral-700);">Agregar Comentario</h3>
          <textarea [(ngModel)]="commentText" rows="4" placeholder="Escribe tu comentario…"
            class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none resize-y mb-6 text-left"
            style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"></textarea>
          <div class="flex items-center justify-center gap-3">
            <button (click)="commentDialogVisible.set(false)"
              class="px-4 py-2 text-sm font-semibold rounded-lg transition-all hover:opacity-80"
              style="background:transparent;color:var(--neutral-500);border:1px solid var(--neutral-300);cursor:pointer;">
              Cancelar
            </button>
            <button (click)="submitComment()" [disabled]="!commentText()"
              class="px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90 disabled:opacity-40"
              style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
              Enviar
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class UsuarioFinalViewComponent {
  private readonly authService = inject(AuthService);

  readonly commentDialogVisible = signal(false);
  readonly commentText = signal('');
  readonly selectedTask = signal<ProjectTask | null>(null);

  readonly myRequests = signal<ProjectTask[]>([]);

  constructor() {
    const user = this.authService.currentUser();
    if (user?.userId) {
      const tenantTasks = filterByTenant(MOCK_TASKS, user.tenantId);
      this.myRequests.set(tenantTasks.filter(t => t.reporterId === user.userId));
    }
  }

  openCommentDialog(task: ProjectTask): void {
    this.selectedTask.set(task);
    this.commentText.set('');
    this.commentDialogVisible.set(true);
  }

  submitComment(): void {
    this.commentDialogVisible.set(false);
    this.commentText.set('');
  }
}
