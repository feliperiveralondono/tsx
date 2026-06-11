import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { PriorityBadgeComponent } from '../../../shared/components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AuthService } from '../../../core/services/auth.service';
import { MOCK_TASKS, filterByTenant } from '../../../core/mocks/mock-data';
import type { ProjectTask, TaskStatus } from '../../../core/types/domain.types';

@Component({
  selector: 'app-agente-view',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent, PriorityBadgeComponent, StatusBadgeComponent],
  template: `
    <app-page-header title="Mis Tareas Sueltas" subtitle="No tienes proyectos asignados" />

    <div class="p-6 flex flex-col gap-4">
      <div class="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium" style="background:rgba(59,130,246,0.1);color:#3B82F6;">
        <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        No estás asignado a ningún proyecto. Contacta a tu administrador para unirte.
      </div>

      <div class="flex items-center gap-3">
        <div class="flex gap-1 rounded-lg p-1" style="background:var(--surface-card-border);">
          @for (opt of FILTER_OPTIONS; track opt.value) {
            <button (click)="setFilter(opt.value)"
              class="px-3 py-1.5 text-xs font-semibold rounded-md transition-all"
              [style.background]="statusFilter() === opt.value ? 'var(--surface-card)' : 'transparent'"
              [style.color]="statusFilter() === opt.value ? 'var(--neutral-700)' : 'var(--neutral-500)'"
              [style.box-shadow]="statusFilter() === opt.value ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'"
              style="border:none;cursor:pointer;">
              {{ opt.label }}
            </button>
          }
        </div>

        <button (click)="createTask()"
          class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-90"
          style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
          <span class="flex items-center gap-1">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            Nueva Tarea
          </span>
        </button>
      </div>

      @if (filteredTasks().length === 0) {
        <div class="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium" style="background:rgba(255,179,0,0.15);color:var(--brand-warning);">
          <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"/>
          </svg>
          No tienes tareas sueltas en esta categoría
        </div>
      } @else {
        <div class="flex flex-col gap-2">
          @for (t of filteredTasks(); track t.id) {
            <div (click)="viewTask(t.id)"
              class="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all"
              style="background:var(--surface-card);border:1px solid var(--surface-card-border);"
              onmouseover="this.style.background='var(--brand-primary-light)'" onmouseout="this.style.background='var(--surface-card)'">
              <span class="flex-1 text-sm" style="color:var(--neutral-700);">{{ t.title }}</span>
              <app-status-badge [status]="t.status" />
              <app-priority-badge [priority]="t.priority" />
              @if (t.dueDate) {
                <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:rgba(59,130,246,0.1);color:#3B82F6;">{{ t.dueDate }}</span>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class AgenteViewComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly statusFilter = signal<TaskStatus | 'ALL'>('ALL');

  readonly FILTER_OPTIONS = [
    { label: 'Todas', value: 'ALL' },
    { label: 'Pendientes', value: 'TODO' },
    { label: 'En Progreso', value: 'IN_PROGRESS' },
    { label: 'Completadas', value: 'DONE' },
  ];

  readonly myTasks = signal<ProjectTask[]>([]);

  constructor() {
    const user = this.authService.currentUser();
    if (user?.userId) {
      const tenantTasks = filterByTenant(MOCK_TASKS, user.tenantId);
      this.myTasks.set(tenantTasks.filter(t => t.assigneeId === user.userId && !t.projectId));
    }
  }

  setFilter(value: string): void {
    this.statusFilter.set(value as TaskStatus | 'ALL');
  }

  readonly filteredTasks = () => {
    const f = this.statusFilter();
    if (f === 'ALL') return this.myTasks();
    return this.myTasks().filter(t => t.status === f);
  };

  createTask(): void {
    this.router.navigate(['/admin/scrum/tasks/new']);
  }

  viewTask(taskId: string): void {
    this.router.navigate(['/admin/scrum/tasks', taskId]);
  }
}
