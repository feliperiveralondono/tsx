import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

interface Task {
  id: string;
  title: string;
  status: 'BACKLOG' | 'IN_PROGRESS' | 'QA' | 'DONE';
  description?: string;
  externalTicketId?: string;
  isUserStory: boolean;
  createdAt?: string;
  updatedAt?: string;
}

const STATUS_LABELS: Record<string, string> = {
  BACKLOG: 'Pendiente',
  IN_PROGRESS: 'En Progreso',
  QA: 'QA',
  DONE: 'Completado'
};

const STATUS_ORDER = ['BACKLOG', 'IN_PROGRESS', 'QA', 'DONE'];
const STATUS_COLORS: Record<string, string> = {
  BACKLOG: '#6b7280',
  IN_PROGRESS: '#3b82f6',
  QA: '#f59e0b',
  DONE: '#22c55e'
};

@Component({
  selector: 'app-project-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6" style="background: var(--neutral-50); min-height: 100vh;">
      <div class="max-w-7xl mx-auto">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h1 class="text-2xl font-bold" style="color: var(--neutral-700);">Proyectos</h1>
            <p class="text-sm mt-1" style="color: var(--neutral-500);">Tablero Kanban de tareas</p>
          </div>
          <div class="flex items-center gap-3">
            <button (click)="showForm.set(true)"
                    class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all"
                    style="background: var(--brand-primary); color: white;">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v14m-7-7h14"/>
              </svg>
              Nueva tarea
            </button>
            <button (click)="refresh()"
                    class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all"
                    style="background: white; color: var(--neutral-600); border: 1px solid var(--surface-card-border);">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
              </svg>
              Actualizar
            </button>
          </div>
        </div>

        @if (showForm()) {
          <div class="mb-6 rounded-xl border p-4" style="background: white; border-color: var(--surface-card-border);">
            <h3 class="text-sm font-semibold mb-3" style="color: var(--neutral-700);">Crear tarea</h3>
            <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input [(ngModel)]="newTitle" placeholder="Título *"
                     class="px-3 py-2 text-sm rounded-lg border" style="border-color: var(--surface-card-border);">
              <input [(ngModel)]="newDescription" placeholder="Descripción"
                     class="px-3 py-2 text-sm rounded-lg border" style="border-color: var(--surface-card-border);">
              <input [(ngModel)]="newTicketId" placeholder="Ticket ID (opcional)"
                     class="px-3 py-2 text-sm rounded-lg border" style="border-color: var(--surface-card-border);">
              <div class="flex items-center gap-3">
                <label class="flex items-center gap-2 text-sm cursor-pointer" style="color: var(--neutral-600);">
                  <input type="checkbox" [(ngModel)]="newIsUserStory" class="rounded">
                  Historia de Usuario
                </label>
                <button (click)="createTask()" [disabled]="!newTitle.trim() || creating()"
                        class="ml-auto px-4 py-2 text-sm font-medium rounded-lg transition-all"
                        style="background: var(--brand-primary); color: white; opacity: 1;">
                  {{ creating() ? 'Creando...' : 'Crear' }}
                </button>
                <button (click)="cancelForm()"
                        class="px-3 py-2 text-sm font-medium rounded-lg transition-all"
                        style="background: transparent; color: var(--neutral-500);">
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        }

        @if (loading()) {
          <div class="flex items-center justify-center py-20">
            <div class="animate-spin rounded-full h-8 w-8" style="border: 2px solid var(--surface-card-border); border-top-color: var(--brand-primary);"></div>
            <span class="ml-3 text-sm" style="color: var(--neutral-500);">Cargando tareas...</span>
          </div>
        } @else {
          <div class="grid grid-cols-4 gap-4">
            @for (col of columns; track col) {
              <div class="rounded-xl border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
                <div class="px-4 py-3 border-b flex items-center gap-2" style="border-color: var(--surface-card-border);">
                  <span class="w-2.5 h-2.5 rounded-full" [style.background]="STATUS_COLORS[col]"></span>
                  <span class="text-sm font-semibold" style="color: var(--neutral-700);">{{ STATUS_LABELS[col] }}</span>
                  <span class="ml-auto text-xs px-2 py-0.5 rounded-full" style="background: var(--neutral-50); color: var(--neutral-500);">
                    {{ grouped()[col]?.length || 0 }}
                  </span>
                </div>
                <div class="p-3 space-y-2 min-h-[200px]">
                  @if (grouped()[col]; as tasks) {
                    @for (task of tasks; track task.id) {
                      <div class="rounded-lg p-3 border text-sm cursor-pointer transition-all hover:shadow-md"
                           style="background: white; border-color: var(--surface-card-border);"
                           draggable="true"
                           (dragstart)="onDragStart(task)"
                           (dragover)="$event.preventDefault()"
                           (drop)="onDrop(task, col)">
                        <p class="font-medium" style="color: var(--neutral-700);">{{ task.title }}</p>
                        @if (task.description) {
                          <p class="text-xs mt-1" style="color: var(--neutral-500);">{{ task.description }}</p>
                        }
                        @if (task.externalTicketId) {
                          <p class="text-xs mt-1" style="color: var(--neutral-400);">Ticket: {{ task.externalTicketId }}</p>
                        }
                        <div class="flex items-center gap-2 mt-2">
                          @if (task.isUserStory) {
                            <span class="text-xs px-1.5 py-0.5 rounded" style="background: #fef3c7; color: #92400e;">US</span>
                          }
                          <span class="text-xs" style="color: var(--neutral-400);">{{ task.updatedAt ? (task.updatedAt | slice:0:10) : '' }}</span>
                        </div>
                      </div>
                    } @empty {
                      <p class="text-xs text-center py-8" style="color: var(--neutral-400);">Sin tareas</p>
                    }
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `
})
export class ProjectDashboardComponent implements OnInit {
  private http = inject(HttpClient);

  tasks = signal<Task[]>([]);
  loading = signal(false);
  showForm = signal(false);
  creating = signal(false);

  newTitle = '';
  newDescription = '';
  newTicketId = '';
  newIsUserStory = false;

  readonly columns = STATUS_ORDER;
  readonly STATUS_LABELS = STATUS_LABELS;
  readonly STATUS_COLORS = STATUS_COLORS;

  grouped = signal<Record<string, Task[]>>({});

  private draggedTask: Task | null = null;

  ngOnInit(): void {
    this.refresh();
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.resetForm();
  }

  private resetForm(): void {
    this.newTitle = '';
    this.newDescription = '';
    this.newTicketId = '';
    this.newIsUserStory = false;
  }

  createTask(): void {
    if (!this.newTitle.trim() || this.creating()) return;
    this.creating.set(true);
    const body: Record<string, any> = { title: this.newTitle.trim() };
    if (this.newDescription) body['description'] = this.newDescription;
    if (this.newTicketId) body['externalTicketId'] = this.newTicketId;
    if (this.newIsUserStory) body['isUserStory'] = true;

    this.http.post<Task>('/api/v1/tasks', body).subscribe({
      next: () => {
        this.creating.set(false);
        this.cancelForm();
        this.refresh();
      },
      error: () => {
        this.creating.set(false);
      }
    });
  }

  refresh(): void {
    this.loading.set(true);
    this.http.get<Task[]>('/api/v1/tasks').subscribe({
      next: tasks => {
        this.tasks.set(tasks);
        this.groupTasks(tasks);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  private groupTasks(tasks: Task[]): void {
    const map: Record<string, Task[]> = {};
    for (const col of STATUS_ORDER) {
      map[col] = tasks.filter(t => t.status === col);
    }
    this.grouped.set(map);
  }

  onDragStart(task: Task): void {
    this.draggedTask = task;
  }

  onDrop(target: Task, newStatus: string): void {
    if (!this.draggedTask || this.draggedTask.status === newStatus) return;
    const taskId = this.draggedTask.id;
    this.draggedTask = null;

    this.http.patch(`/api/v1/tasks/${taskId}/status`, { status: newStatus }).subscribe({
      next: () => this.refresh(),
      error: () => this.refresh()
    });
  }
}
