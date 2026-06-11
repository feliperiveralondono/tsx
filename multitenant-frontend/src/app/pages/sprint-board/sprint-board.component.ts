import { Component, inject, input, signal, computed, DestroyRef, effect } from '@angular/core';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { permissions } from '../../core/utils/permissions';
import { MOCK_TASKS } from '../../core/mocks/mock-data';
import type { Sprint, ProjectTask, TasksByStatus, TaskStatus, Priority, TaskType } from '../../core/types/domain.types';
import { KanbanColumnComponent, type KanbanColumnDef } from '../../shared/components/kanban-column/kanban-column.component';
import { BoardFiltersComponent, type BoardFilters } from '../../shared/components/board-filters/board-filters.component';
import { SprintBoardService } from './sprint-board.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { CreateTaskDialogComponent } from '../../shared/dialogs/create-task-dialog/create-task-dialog.component';
import { TaskDetailDialogComponent } from '../../shared/dialogs/task-detail-dialog/task-detail-dialog.component';

@Component({
  selector: 'app-sprint-board',
  standalone: true,
  imports: [
    DatePipe,
    KanbanColumnComponent, BoardFiltersComponent, PageHeaderComponent, CreateTaskDialogComponent, TaskDetailDialogComponent,
  ],
  providers: [SprintBoardService],
  template: `
    <app-page-header
      [title]="sprint()?.name ?? 'Tablero'"
      subtitle="Arrastra tareas entre columnas para actualizar su estado"
      [showBreadcrumb]="true"
    />

    <div class="p-6 flex flex-col gap-4">
      @if (isLoading()) {
        <div class="rounded-xl p-6 border" style="background:var(--surface-card);border-color:var(--surface-card-border);">
          <span class="text-sm" style="color:var(--neutral-500);">Cargando tablero…</span>
        </div>
      } @else {
        <!-- Sprint info bar -->
        <div class="flex items-center gap-4 flex-wrap p-3 rounded-xl border shadow-sm" style="background:var(--surface-card);border-color:var(--surface-card-border);">
          <div class="flex items-center gap-2">
            <strong class="text-base" style="color:var(--neutral-700);">{{ sprint()?.name }}</strong>
            @if (sprint()?.goal) {
              <span class="px-2 py-1 rounded-md text-xs" style="background:var(--surface-card-border);color:var(--neutral-600);">{{ sprint()!.goal }}</span>
            }
          </div>

          <div class="flex items-center gap-3 flex-1">
            <div class="w-32 h-2 rounded-full overflow-hidden" style="background:var(--surface-card-border);">
              <div class="h-full rounded-full transition-all" [style.width.%]="progressPct()" style="background:var(--brand-primary);"></div>
            </div>
            @if (daysRemaining(); as days) {
              <span class="text-xs font-semibold px-2 py-0.5 rounded-full"
                [style.background]="days <= 3 ? 'var(--brand-error-light)' : 'rgba(255,179,0,0.15)'"
                [style.color]="days <= 3 ? 'var(--brand-error)' : 'var(--brand-warning)'">
                {{ days }} días restantes
              </span>
            }
          </div>

          <div class="flex items-center gap-2 ml-auto">
            @if (canManage()) {
              <button (click)="confirmCompleteSprint()"
                class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-90"
                style="background:var(--brand-warning);color:white;border:none;cursor:pointer;">
                Completar Sprint
              </button>
            }
            <button (click)="openNewTask()"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
              style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
              <span class="flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                </svg>
                Nueva Tarea
              </span>
            </button>
          </div>
        </div>

        <!-- Filters -->
        <app-board-filters
          [allTasks]="allTasks()"
          [totalCount]="totalTaskCount()"
          (filtersChanged)="onFiltersChanged($event)"
        />

        <!-- Board columns -->
        <div class="flex gap-4 overflow-x-auto pb-2" cdkDropListGroup>
          @for (col of columns; track col.status) {
            <app-kanban-column
              [column]="col"
              [tasks]="tasksByStatus()[col.status]"
              [canDrag]="canDrag()"
              (onTaskMoved)="onTaskMoved($event.taskId, col.status, $event.newStatus)"
              (onViewDetail)="viewTask($event)"
              (onCreateTask)="openNewTaskWithStatus($event)"
              (onDelete)="onTaskDeleted($event)"
            />
          }
        </div>

        <app-task-detail-dialog
          [visible]="showTaskDetail()"
          [taskId]="selectedTaskId()"
          (onCancel)="showTaskDetail.set(false); selectedTaskId.set('')"
          (onTaskUpdated)="reloadTasks()"
          (onDeleteTask)="onTaskDeleted($event); showTaskDetail.set(false); selectedTaskId.set('')"
        />

        <app-create-task-dialog
          [visible]="showNewTaskDialog()"
          [initialValues]="{ projectId: projectId() }"
          (onCancel)="showNewTaskDialog.set(false)"
          (taskCreated)="onTaskCreated()"
        />
      }
    </div>
  `,
})
export class SprintBoardComponent {
  readonly sprintId = input.required<string>();
  readonly projectId = input.required<string>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly boardService = inject(SprintBoardService);

  readonly sprint = signal<Sprint | null>(null);
  readonly allTasks = signal<ProjectTask[]>([]);
  readonly isLoading = signal(true);
  readonly showTaskDetail = signal(false);
  readonly selectedTaskId = signal('');
  readonly showNewTaskDialog = signal(false);

  readonly activeFilters = signal<BoardFilters>({
    searchTerm: '',
    assigneeIds: [],
    priorities: [],
    taskTypes: [],
  });

  readonly columns: KanbanColumnDef[] = [
    { status: 'BACKLOG', label: 'Backlog', color: '#6B7280' },
    { status: 'TODO', label: 'Por Hacer', color: '#3B82F6' },
    { status: 'IN_PROGRESS', label: 'En Progreso', color: '#F59E0B' },
    { status: 'QA', label: 'En QA', color: '#8B5CF6' },
    { status: 'DONE', label: 'Completado', color: '#10B981' },
  ];

  readonly canManage = computed(() =>
    permissions.canManageSprints(
      this.authService.globalRole()!,
      this.authService.getProjectRole(this.projectId()),
    ),
  );

  readonly canDrag = computed(() =>
    permissions.canMoveTask(
      this.authService.globalRole()!,
      this.authService.getProjectRole(this.projectId()),
    ),
  );

  readonly daysRemaining = computed(() => {
    const s = this.sprint();
    if (!s || !s.endDate) return null;
    const diff = Math.ceil(
      (new Date(s.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
    return diff > 0 ? diff : 0;
  });

  readonly progressPct = computed(() => {
    const tasks = this.allTasks();
    if (tasks.length === 0) return 0;
    const done = tasks.filter(t => t.status === 'DONE' || t.status === 'CANCELLED').length;
    return Math.round((done / tasks.length) * 100);
  });

  readonly totalTaskCount = computed(() => this.allTasks().length);

  readonly tasksByStatus = computed<TasksByStatus>(() => {
    const filtered = this.applyFilters(this.allTasks());
    return {
      BACKLOG: filtered.filter(t => t.status === 'BACKLOG'),
      TODO: filtered.filter(t => t.status === 'TODO'),
      IN_PROGRESS: filtered.filter(t => t.status === 'IN_PROGRESS'),
      QA: filtered.filter(t => t.status === 'QA'),
      DONE: filtered.filter(t => t.status === 'DONE'),
      CANCELLED: filtered.filter(t => t.status === 'CANCELLED'),
    };
  });

  private applyFilters(tasks: ProjectTask[]): ProjectTask[] {
    const filters = this.activeFilters();
    let result = tasks;

    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      result = result.filter(
        t =>
          t.title.toLowerCase().includes(term) ||
          t.description.toLowerCase().includes(term),
      );
    }

    if (filters.assigneeIds.length > 0) {
      result = result.filter(t => t.assigneeId && filters.assigneeIds.includes(t.assigneeId));
    }

    if (filters.priorities.length > 0) {
      result = result.filter(t => filters.priorities.includes(t.priority));
    }

    if (filters.taskTypes.length > 0) {
      result = result.filter(t => filters.taskTypes.includes(t.taskType));
    }

    return result;
  }

  constructor() {
    effect((onCleanup) => {
      const id = this.sprintId();
      if (!id) return;
      const timer = setTimeout(() => {
        this.isLoading.set(true);
        forkJoin({
          sprints: this.api.getSprintsByProject(this.projectId()),
          tasks: this.api.getTasksBySprintId(id),
        }).pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe(({ sprints, tasks }) => {
            this.sprint.set(sprints.find(s => s.id === id) ?? null);
            this.allTasks.set(tasks);
            this.isLoading.set(false);
          });
      });
      onCleanup(() => clearTimeout(timer));
    });
  }

  onFiltersChanged(filters: BoardFilters): void {
    this.activeFilters.set(filters);
  }

  onTaskMoved(taskId: string, newStatus: TaskStatus, _oldStatus: TaskStatus): void {
    const task = this.allTasks().find(t => t.id === taskId);
    if (!task) return;
    const fromStatus = task.status;

    if (newStatus === 'DONE' || fromStatus === 'DONE') {
      const isComplete = newStatus === 'DONE';
      if (confirm(isComplete ? '¿Marcar como completada? Esta acción puede ser revertida.' : '¿Reabrir esta tarea?')) {
        this.boardService.moveTask(this.allTasks, taskId, fromStatus, newStatus).subscribe();
      } else {
        this.allTasks.update(tasks =>
          tasks.map(t => (t.id === taskId ? { ...t, status: fromStatus } : t)),
        );
      }
      this.allTasks.update(tasks =>
        tasks.map(t => (t.id === taskId ? { ...t, status: fromStatus } : t)),
      );
    } else {
      this.boardService.moveTask(this.allTasks, taskId, fromStatus, newStatus).subscribe();
    }
  }

  viewTask(taskId: string): void {
    this.selectedTaskId.set(taskId);
    this.showTaskDetail.set(true);
  }

  reloadTasks(): void {
    this.api.getTasksBySprintId(this.sprintId()).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(tasks => {
      this.allTasks.set(tasks);
    });
  }

  openNewTask(): void {
    this.showNewTaskDialog.set(true);
  }

  openNewTaskWithStatus(_status: TaskStatus): void {
    this.showNewTaskDialog.set(true);
  }

  onTaskCreated(): void {
    this.showNewTaskDialog.set(false);
    this.reloadTasks();
  }

  onTaskDeleted(taskId: string): void {
    this.allTasks.update(list => list.filter(t => t.id !== taskId));
  }

  confirmCompleteSprint(): void {
    const s = this.sprint();
    if (s && confirm('¿Estás seguro de completar este sprint? Las tareas incompletas se moverán al backlog.')) {
      this.allTasks.update(tasks =>
        tasks.map(t =>
          t.sprintId === s.id && t.status !== 'DONE' && t.status !== 'CANCELLED'
            ? { ...t, sprintId: null }
            : t,
        ),
      );
      this.api.completeSprint(this.projectId(), s.id, {}).subscribe({
        next: (updated) => {
          this.sprint.set(updated);
        },
      });
    }
  }
}
