import { Component, inject, input, output, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import type { Sprint, ProjectTask } from '../../../core/types/domain.types';
import { MOCK_TASKS } from '../../../core/mocks/mock-data';
import { ApiService } from '../../../core/services/api.service';
import { StatusBadgeComponent } from '../../components/status-badge/status-badge.component';

@Component({
  selector: 'app-complete-sprint-dialog',
  standalone: true,
  imports: [FormsModule, ToastModule, StatusBadgeComponent],
  providers: [MessageService],
  template: `
    @if (visible()) {
      <div class="modal-overlay" (click)="cancel()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <!-- Header -->
          <div class="modal-header">
            <h2 class="modal-title">Completar Sprint</h2>
            <button class="modal-close" (click)="cancel()">&times;</button>
          </div>

          <!-- Body -->
          <div class="modal-body">
            <!-- Sprint name -->
            <div class="sprint-name">{{ sprint().name }}</div>

            <!-- Summary stats -->
            <div class="stats-row">
              <span class="stat stat-success">{{ doneCount() }} completadas</span>
              <span class="stat stat-warn">{{ incompleteCount() }} incompletas</span>
              <span class="stat stat-primary">Velocidad: {{ velocity() }} SP</span>
            </div>

            <!-- Incomplete tasks -->
            @if (incompleteTasks().length > 0) {
              <div class="section">
                <label class="section-label">Tareas incompletas</label>
                <div class="task-list">
                  @for (task of incompleteTasks(); track task.id) {
                    <div class="task-row" [class.selected]="selectedTask()?.id === task.id" (click)="selectedTask.set(task)">
                      <span class="task-title">{{ task.title }}</span>
                      <app-status-badge [status]="task.status" />
                    </div>
                  }
                </div>
              </div>

              <!-- Move incomplete tasks -->
              <div class="section">
                <label class="section-label">Mover tareas incompletas a:</label>
                <div class="radio-group">
                  <label class="radio-option" [class.active]="moveToBacklog()">
                    <input type="radio" name="moveOption" [checked]="moveToBacklog()" (change)="moveToBacklog.set(true); moveToPlannedSprint.set(false)" />
                    <span class="radio-dot"></span>
                    Mover al Backlog
                  </label>
                  <label class="radio-option" [class.active]="moveToPlannedSprint()">
                    <input type="radio" name="moveOption" [checked]="moveToPlannedSprint()" (change)="moveToPlannedSprint.set(true); moveToBacklog.set(false)" />
                    <span class="radio-dot"></span>
                    Mover a otro Sprint
                  </label>
                </div>

                @if (moveToPlannedSprint()) {
                  <select
                    [(ngModel)]="targetSprintId"
                    class="sprint-select"
                  >
                    <option [ngValue]="null" disabled>Seleccionar sprint…</option>
                    @for (s of plannedSprints(); track s.id) {
                      <option [ngValue]="s.id">{{ s.name }}</option>
                    }
                  </select>
                }
              </div>
            }

            <div class="warning-msg">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
              Esta acción no se puede deshacer
            </div>
          </div>

          <!-- Footer -->
          <div class="modal-footer">
            <button class="btn-cancel" (click)="cancel()">Cancelar</button>
            <button class="btn-complete" [disabled]="isCompleting()" (click)="confirm()">
              @if (isCompleting()) {
                <span class="spinner"></span>
                Completando…
              } @else {
                Completar Sprint
              }
            </button>
          </div>
        </div>
      </div>
    }

    <p-toast />
  `,
  styles: [`
    .modal-overlay {
      position: fixed; inset: 0; z-index: 1000;
      background: var(--c-bg, #f6f7fb);
      background: rgba(0,0,0,0.35);
      backdrop-filter: blur(2px);
      display: flex; align-items: center; justify-content: center;
    }
    .modal-card {
      width: 520px; max-width: calc(100vw - 2rem);
      background: var(--c-surface, #ffffff);
      border-radius: var(--radius-xl, 10px);
      box-shadow: 0 20px 60px rgba(0,0,0,0.15);
      overflow: hidden;
      font-family: var(--font-body, 'DM Sans', system-ui, sans-serif);
    }
    .modal-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--c-border, rgba(0,0,0,0.06));
    }
    .modal-title {
      font-family: var(--font-display, 'Fraunces', Georgia, serif);
      font-size: 1.125rem; font-weight: 700;
      color: var(--c-text, #1a1a2e); margin: 0;
    }
    .modal-close {
      background: none; border: none; font-size: 1.5rem;
      color: var(--c-muted, #8b8fa3); cursor: pointer; padding: 0; line-height: 1;
    }
    .modal-close:hover { color: var(--c-text, #1a1a2e); }
    .modal-body {
      padding: 1.5rem; display: flex; flex-direction: column; gap: 1.25rem;
    }
    .sprint-name {
      font-family: var(--font-display, 'Fraunces', Georgia, serif);
      font-size: 1rem; font-weight: 600;
      color: var(--c-text, #1a1a2e);
    }
    .stats-row {
      display: flex; gap: 0.5rem; flex-wrap: wrap;
    }
    .stat {
      padding: 0.375rem 0.75rem;
      border-radius: 100px;
      font-size: var(--text-sm, 12px);
      font-weight: 600;
    }
    .stat-success { background: rgba(22,163,74,0.1); color: var(--c-success, #16a34a); }
    .stat-warn { background: rgba(245,158,11,0.1); color: var(--c-warning, #f59e0b); }
    .stat-primary { background: var(--c-primary-light, rgba(99,102,241,0.1)); color: var(--c-primary, #6366f1); }
    .section { display: flex; flex-direction: column; gap: 0.5rem; }
    .section-label {
      font-size: var(--text-sm, 12px);
      font-weight: 600;
      color: var(--c-muted, #8b8fa3);
      letter-spacing: 0.3px;
    }
    .task-list {
      display: flex; flex-direction: column; gap: 0.25rem;
      max-height: 200px; overflow-y: auto;
    }
    .task-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 0.5rem 0.75rem;
      border-radius: var(--radius-md, 8px);
      cursor: pointer;
      transition: background 0.15s;
    }
    .task-row:hover { background: var(--c-primary-light, rgba(99,102,241,0.1)); }
    .task-row.selected { background: var(--c-primary-light, rgba(99,102,241,0.1)); }
    .task-title {
      font-size: var(--text-base, 13px);
      color: var(--c-text, #1a1a2e);
      font-weight: 500;
    }
    .radio-group {
      display: flex; flex-direction: column; gap: 0.375rem;
    }
    .radio-option {
      display: flex; align-items: center; gap: 0.5rem;
      padding: 0.5rem 0.75rem;
      border-radius: var(--radius-md, 8px);
      cursor: pointer;
      font-size: var(--text-base, 13px);
      color: var(--c-text, #1a1a2e);
      transition: background 0.15s;
      position: relative;
    }
    .radio-option:hover,
    .radio-option.active { background: var(--c-primary-light, rgba(99,102,241,0.1)); }
    .radio-option input { position: absolute; opacity: 0; width: 0; height: 0; }
    .radio-dot {
      width: 18px; height: 18px;
      border: 2px solid var(--c-border, rgba(0,0,0,0.12));
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      transition: border-color 0.15s, background 0.15s;
    }
    .radio-option.active .radio-dot {
      border-color: var(--c-primary, #6366f1);
      background: var(--c-primary, #6366f1);
      box-shadow: inset 0 0 0 3px white;
    }
    .sprint-select {
      width: 100%;
      padding: 0.625rem 0.75rem;
      border: 1.5px solid var(--c-border, rgba(0,0,0,0.1));
      border-radius: var(--radius-md, 8px);
      font-size: var(--text-base, 13px);
      font-family: var(--font-body, 'DM Sans', system-ui, sans-serif);
      color: var(--c-text, #1a1a2e);
      background: var(--c-surface, #ffffff);
      outline: none;
      appearance: none;
      -webkit-appearance: none;
      cursor: pointer;
      transition: border-color 0.2s;
    }
    .sprint-select:focus {
      border-color: var(--c-primary, #6366f1);
    }
    .warning-msg {
      display: flex; align-items: center; gap: 0.5rem;
      padding: 0.625rem 0.75rem;
      border-radius: var(--radius-md, 8px);
      font-size: var(--text-sm, 12px);
      font-weight: 500;
      background: rgba(245,158,11,0.08);
      color: var(--c-warning, #f59e0b);
    }
    .warning-msg svg { flex-shrink: 0; }
    .modal-footer {
      display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem;
      padding: 1rem 1.5rem;
      border-top: 1px solid var(--c-border, rgba(0,0,0,0.06));
    }
    .btn-cancel {
      padding: 0.5rem 1.25rem;
      border-radius: var(--radius-md, 8px);
      font-size: var(--text-base, 13px);
      font-weight: 600;
      font-family: var(--font-body, 'DM Sans', system-ui, sans-serif);
      background: transparent;
      color: var(--c-muted, #8b8fa3);
      border: 1.5px solid var(--c-border, rgba(0,0,0,0.1));
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .btn-cancel:hover {
      background: var(--c-primary-light, rgba(99,102,241,0.1));
      border-color: var(--c-primary, #6366f1);
      color: var(--c-primary, #6366f1);
    }
    .btn-complete {
      display: inline-flex; align-items: center; gap: 0.5rem;
      padding: 0.5rem 1.25rem;
      border-radius: var(--radius-md, 8px);
      font-size: var(--text-base, 13px);
      font-weight: 600;
      font-family: var(--font-body, 'DM Sans', system-ui, sans-serif);
      background: var(--c-primary, #6366f1);
      color: white;
      border: none;
      cursor: pointer;
      transition: opacity 0.2s;
    }
    .btn-complete:hover:not(:disabled) { opacity: 0.9; }
    .btn-complete:disabled { opacity: 0.45; cursor: not-allowed; }
    .spinner {
      display: inline-block; width: 14px; height: 14px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: white; border-radius: 50%;
      animation: spin 0.6s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class CompleteSprintDialogComponent {
  private readonly messageService = inject(MessageService);
  private readonly api = inject(ApiService);

  readonly visible = input(false);
  readonly sprint = input.required<Sprint>();
  readonly allSprints = input<Sprint[]>([]);
  readonly projectId = input.required<string>();
  readonly onCancel = output<void>();
  readonly sprintCompleted = output<Sprint>();

  readonly moveToBacklog = signal(true);
  readonly moveToPlannedSprint = signal(false);
  readonly targetSprintId = signal<string | null>(null);
  readonly selectedTask = signal<ProjectTask | null>(null);
  readonly isCompleting = signal(false);

  readonly sprintTasks = computed(() =>
    MOCK_TASKS.filter(t => t.sprintId === this.sprint().id),
  );

  readonly doneCount = computed(() =>
    this.sprintTasks().filter(t => t.status === 'DONE').length,
  );

  readonly incompleteCount = computed(() =>
    this.sprintTasks().filter(t => t.status !== 'DONE' && t.status !== 'CANCELLED').length,
  );

  readonly incompleteTasks = computed(() =>
    this.sprintTasks().filter(t => t.status !== 'DONE' && t.status !== 'CANCELLED'),
  );

  readonly velocity = computed(() =>
    this.sprintTasks()
      .filter(t => t.status === 'DONE')
      .reduce((sum, t) => sum + (t.storyPoints ?? 0), 0),
  );

  readonly plannedSprints = computed(() =>
    this.allSprints().filter(s => s.status === 'PLANNING' && s.id !== this.sprint().id),
  );

  confirm(): void {
    this.isCompleting.set(true);
    const sprint = this.sprint();

    // Move incomplete tasks if needed
    const incomplete = this.incompleteTasks();
    if (incomplete.length > 0) {
      if (this.moveToBacklog()) {
        incomplete.forEach(t => {
          t.sprintId = null;
        });
      } else if (this.moveToPlannedSprint() && this.targetSprintId()) {
        incomplete.forEach(t => {
          t.sprintId = this.targetSprintId();
        });
      }
    }

    this.api.completeSprint(this.projectId(), sprint.id, {
      endDate: new Date().toISOString(),
    }).subscribe({
      next: (updated) => {
        const completed: Sprint = {
          ...updated,
          velocity: this.velocity(),
        };
        this.isCompleting.set(false);
        this.sprintCompleted.emit(completed);
        this.messageService.add({
          severity: 'success',
          summary: 'Sprint completado',
          detail: `${sprint.name} ha sido completado`,
        });
        this.cancel();
      },
      error: () => {
        this.isCompleting.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo completar el sprint',
        });
      },
    });
  }

  cancel(): void {
    this.moveToBacklog.set(true);
    this.moveToPlannedSprint.set(false);
    this.targetSprintId.set(null);
    this.selectedTask.set(null);
    this.isCompleting.set(false);
    this.onCancel.emit();
  }
}
