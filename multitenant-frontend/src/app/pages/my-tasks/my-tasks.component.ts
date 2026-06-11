import { Component, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ButtonModule } from 'primeng/button';
import { PanelModule } from 'primeng/panel';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { MOCK_TASKS, filterByTenant } from '../../core/mocks/mock-data';
import type { ProjectTask } from '../../core/types/domain.types';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { TaskListItemComponent } from '../../shared/components/task-list-item/task-list-item.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-my-tasks',
  standalone: true,
  imports: [
    DatePipe, SelectButtonModule, ButtonModule, PanelModule, FormsModule,
    PageHeaderComponent, TaskListItemComponent, EmptyStateComponent,
  ],
  template: `
    <app-page-header title="Mis Tareas" subtitle="Todas tus tareas asignadas" [showBreadcrumb]="true" />

    <div class="my-tasks">
      <div class="toolbar">
        <p-selectButton
          [options]="VIEW_OPTIONS"
          [(ngModel)]="viewMode"
          optionLabel="label"
          optionValue="value"
        />
        <button pButton label="Nueva Tarea Suelta" icon="pi pi-plus" size="small" (click)="createTask()"></button>
      </div>

      @if (myTasks().length === 0) {
        <app-empty-state icon="pi pi-check-square" title="Sin tareas" description="No tienes tareas asignadas" />
      } @else {
        @if (viewMode() === 'list') {
          <div class="sections">
            @if (overdueToday().length > 0) {
              <p-panel header="📌 Vencidas" [toggleable]="true" [collapsed]="false">
                <div class="task-section">
                  @for (t of overdueToday(); track t.id) {
                    <app-task-list-item [task]="t" (onViewDetail)="viewTask($event)" />
                  }
                </div>
              </p-panel>
            }

            @if (dueToday().length > 0) {
              <p-panel header="🔥 Hoy" [toggleable]="true" [collapsed]="false">
                <div class="task-section">
                  @for (t of dueToday(); track t.id) {
                    <app-task-list-item [task]="t" (onViewDetail)="viewTask($event)" />
                  }
                </div>
              </p-panel>
            }

            @if (dueThisWeek().length > 0) {
              <p-panel header="📅 Esta semana" [toggleable]="true" [collapsed]="false">
                <div class="task-section">
                  @for (t of dueThisWeek(); track t.id) {
                    <app-task-list-item [task]="t" (onViewDetail)="viewTask($event)" />
                  }
                </div>
              </p-panel>
            }

            @if (noDate().length > 0) {
              <p-panel header="📦 Sin fecha" [toggleable]="true" [collapsed]="true">
                <div class="task-section">
                  @for (t of noDate(); track t.id) {
                    <app-task-list-item [task]="t" (onViewDetail)="viewTask($event)" />
                  }
                </div>
              </p-panel>
            }

            @if (completed().length > 0) {
              <p-panel header="✅ Completadas" [toggleable]="true" [collapsed]="true">
                <div class="task-section">
                  @for (t of completed(); track t.id) {
                    <app-task-list-item [task]="t" (onViewDetail)="viewTask($event)" />
                  }
                </div>
              </p-panel>
            }
          </div>
        } @else {
          <div class="kanban-placeholder">
            <p> Vista Kanban: próximamente </p>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .my-tasks { padding: 1.5rem 2rem; display: flex; flex-direction: column; gap: 1rem; }
    .toolbar { display: flex; align-items: center; gap: 1rem; }
    .sections { display: flex; flex-direction: column; gap: 1rem; }
    .task-section { display: flex; flex-direction: column; gap: 0.375rem; }
    .kanban-placeholder { padding: 2rem; text-align: center; color: #B0B0B0; }
  `]
})
export class MyTasksComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly myTasks = signal<ProjectTask[]>([]);
  readonly viewMode = signal<'list' | 'kanban'>('list');
  readonly isLoading = signal(false);

  readonly VIEW_OPTIONS = [
    { label: 'Lista', value: 'list' },
    { label: 'Kanban', value: 'kanban' },
  ];

  private readonly currentUserId = computed(() => this.auth.currentUser()?.userId);
  private readonly currentTenantId = computed(() => this.auth.currentUser()?.tenantId);
  private readonly userTasks = computed(() =>
    filterByTenant(MOCK_TASKS, this.currentTenantId()).filter(t => t.assigneeId === this.currentUserId()),
  );

  readonly overdueToday = computed(() =>
    this.userTasks().filter(t =>
      !!t.dueDate && new Date(t.dueDate) < new Date() &&
      t.status !== 'DONE' && t.status !== 'CANCELLED',
    ),
  );

  readonly dueToday = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return this.userTasks().filter(t => {
      if (!t.dueDate || t.status === 'DONE' || t.status === 'CANCELLED') return false;
      const d = new Date(t.dueDate);
      return d >= today && d < tomorrow;
    });
  });

  readonly dueThisWeek = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekEnd = new Date(today);
    weekEnd.setDate(weekEnd.getDate() + 7);
    return this.userTasks().filter(t => {
      if (!t.dueDate || t.status === 'DONE' || t.status === 'CANCELLED') return false;
      const d = new Date(t.dueDate);
      return d >= today && d <= weekEnd && !this.dueToday().includes(t);
    });
  });

  readonly noDate = computed(() =>
    this.userTasks().filter(t =>
      !t.dueDate && t.status !== 'DONE' && t.status !== 'CANCELLED',
    ),
  );

  readonly completed = computed(() =>
    this.userTasks().filter(t =>
      t.status === 'DONE' || t.status === 'CANCELLED',
    ),
  );

  viewTask(taskId: string): void {
    this.router.navigate(['/tasks', taskId]);
  }

  createTask(): void {
    this.router.navigate(['/tasks/new']);
  }
}
