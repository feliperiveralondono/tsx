import { Component, input, output, computed, inject } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { Router } from '@angular/router';
import { TooltipModule } from 'primeng/tooltip';
import type { Project } from '../../../core/types/domain.types';
import { AuthService } from '../../../core/services/auth.service';
import { permissions } from '../../../core/utils/permissions';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { MOCK_TASKS, MOCK_MEMBERS } from '../../../core/mocks/mock-data';

@Component({
  selector: 'app-project-card',
  standalone: true,
  imports: [SlicePipe, StatusBadgeComponent, TooltipModule],
  template: `
    <div class="rounded-xl p-4 sm:p-5 border flex flex-col gap-3 relative" style="background:var(--c-surface);border-color:var(--c-border);box-shadow:var(--shadow-sm);font-family:var(--font-body);">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-3 h-3 rounded-full flex-shrink-0" [style.background]="color()"></span>
          <span class="text-base font-bold truncate" style="color:var(--c-text);font-family:var(--font-display);">{{ project().name }}</span>
        </div>
        @if (canDelete()) {
          <button (click)="onDelete.emit(project().id)"
            class="p-1.5 rounded-lg transition-all hover:opacity-80 flex-shrink-0"
            style="background:transparent;border:1px solid var(--c-border);cursor:pointer;"
            [pTooltip]="'Eliminar proyecto'"
            tooltipPosition="left">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color:var(--c-muted);">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        }
      </div>

      <div class="flex items-center gap-1.5 flex-wrap">
        <app-status-badge [status]="project().status" />
        <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:var(--c-primary-light);color:var(--c-primary);">
          {{ project().visibility }}
        </span>
      </div>

      <div class="flex flex-wrap gap-2 text-xs" style="color:var(--c-muted);">
        <span class="px-2 py-1 rounded-md" style="background:var(--c-bg);">
          {{ project().startDate ? (project().startDate | slice:0:7) : 'Sin inicio' }}
        </span>
        <span class="px-2 py-1 rounded-md" style="background:var(--c-bg);">
          {{ project().dueDate ? (project().dueDate | slice:0:7) : 'Sin fin' }}
        </span>
      </div>

      <div class="w-full h-2 rounded-full overflow-hidden" style="background:var(--c-border);">
        <div class="h-full rounded-full transition-all" [style.width.%]="progressPct()" style="background:var(--c-primary);"></div>
      </div>

      <div class="flex items-center gap-1 flex-wrap">
        @for (member of visibleMembers(); track member.userId) {
          <span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 border-white"
            style="background:var(--c-primary-light);color:var(--c-primary);font-family:var(--font-body);">
            {{ member.userId[0] }}
          </span>
        }
        @if (extraCount() > 0) {
          <span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs font-semibold"
            style="background:var(--c-primary-light);color:var(--c-primary);font-family:var(--font-body);">
            +{{ extraCount() }}
          </span>
        }
      </div>

      <div class="flex items-center justify-end gap-2 mt-auto">
        @if (canArchive()) {
          <button (click)="onArchive.emit(project().id)"
            class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-80"
            style="background:transparent;color:var(--c-muted);border:1px solid var(--c-border);cursor:pointer;font-family:var(--font-body);">
            Archivar
          </button>
        }
        <button (click)="viewBoard()"
          class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-90"
          style="background:var(--c-primary);color:white;border:none;cursor:pointer;font-family:var(--font-body);">
          Ver Proyecto
        </button>
      </div>
    </div>
  `,
})
export class ProjectCardComponent {
  readonly project = input.required<Project>();
  readonly color = input('#4F46E5');
  readonly onArchive = output<string>();
  readonly onDelete = output<string>();
  readonly onViewBoard = output<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly projectMembers = computed(() =>
    MOCK_MEMBERS.filter(m => m.projectId === this.project().id),
  );

  readonly visibleMembers = computed(() => this.projectMembers().slice(0, 4));
  readonly extraCount = computed(() => Math.max(0, this.projectMembers().length - 4));

  readonly progressPct = computed(() => {
    const tasks = MOCK_TASKS.filter(t => t.projectId === this.project().id);
    if (tasks.length === 0) return 0;
    const done = tasks.filter(t => t.status === 'DONE' || t.status === 'CANCELLED').length;
    return Math.round((done / tasks.length) * 100);
  });

  readonly canArchive = computed(() => {
    const user = this.auth.currentUser();
    if (!user) return false;
    const projectRole = this.auth.getProjectRole(this.project().id);
    return permissions.canArchiveProject(user.globalRole, projectRole, this.project().ownerId, user.userId);
  });

  readonly canDelete = computed(() => {
    const user = this.auth.currentUser();
    if (!user) return false;
    const isOwner = this.project().ownerId === user.userId;
    const isSuperAdmin = user.globalRole === 'SUPER_ADMIN';
    const isAdminEmpresa = user.globalRole === 'ADMIN_EMPRESA';
    const isGlobalPM = user.globalRole === 'PM';
    const projectRole = this.auth.getProjectRole(this.project().id);
    const isProjectPM = projectRole === 'PM';
    return isOwner || isSuperAdmin || isAdminEmpresa || isGlobalPM || isProjectPM;
  });

  viewBoard(): void {
    this.onViewBoard.emit(this.project().id);
    this.router.navigate(['/admin/scrum/projects', this.project().id]);
  }
}
