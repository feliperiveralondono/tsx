import { Component, input, output } from '@angular/core';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { BadgeModule } from 'primeng/badge';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import type { ProjectTask, TaskStatus } from '../../../core/types/domain.types';
import { TaskCardComponent } from '../task-card/task-card.component';

export interface KanbanColumnDef {
  status: TaskStatus;
  label: string;
  color: string;
}

@Component({
  selector: 'app-kanban-column',
  standalone: true,
  imports: [DragDropModule, BadgeModule, ButtonModule, MessageModule, TaskCardComponent],
  template: `
    <div class="column" [style.border-top-color]="column().color">
      <div class="column-header">
        <span class="column-label">{{ column().label }}</span>
        <p-badge [value]="tasks().length" />
        <button
          pButton
          icon="pi pi-plus"
          class="p-button-text p-button-sm add-btn"
          (click)="onCreateTask.emit(column().status)"
        ></button>
      </div>

      <div
        class="task-list"
        cdkDropList
        [cdkDropListData]="tasks()"
        (cdkDropListDropped)="onDrop($event)"
        [id]="column().status"
      >
        @for (task of tasks(); track task.id) {
          <app-task-card
            [task]="task"
            [canDrag]="canDrag()"
            (onViewDetail)="onViewDetail.emit($event)"
            (onStatusChange)="onTaskStatusChange.emit({ taskId: task.id, newStatus: $event })"
            (onDelete)="onDelete.emit($event)"
          />
        }

        @if (tasks().length === 0) {
          <div class="empty-state">
            <i class="pi pi-inbox"></i>
            <span>Sin tareas aquí</span>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .column {
      flex: 1;
      min-width: 280px;
      max-width: 340px;
      background: #F8F9FA;
      border-radius: 8px;
      border-top: 3px solid;
      display: flex;
      flex-direction: column;
      max-height: calc(100vh - 320px);
    }
    .column-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #E8E8E8;
    }
    .column-label { font-size: 0.8125rem; font-weight: 600; color: #565557; text-transform: uppercase; letter-spacing: 0.5px; }
    .add-btn { margin-left: auto; }
    .task-list {
      flex: 1;
      padding: 0.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      overflow-y: auto;
      min-height: 60px;
    }
    .task-list.cdk-drop-list-dragging { background: #EEEEFF; }
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem 1rem;
      color: #CCC;
      gap: 0.5rem;
      font-size: 0.8125rem;
    }
  `]
})
export class KanbanColumnComponent {
  readonly column = input.required<KanbanColumnDef>();
  readonly tasks = input.required<ProjectTask[]>();
  readonly canDrag = input(false);
  readonly connectedTo = input<string[]>([]);

  readonly onTaskMoved = output<{ taskId: string; newStatus: TaskStatus }>();
  readonly onViewDetail = output<string>();
  readonly onCreateTask = output<TaskStatus>();
  readonly onTaskStatusChange = output<{ taskId: string; newStatus: TaskStatus }>();
  readonly onDelete = output<string>();

  onDrop(event: CdkDragDrop<ProjectTask[]>): void {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      const task = event.previousContainer.data[event.previousIndex];
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
      this.onTaskMoved.emit({ taskId: task.id, newStatus: this.column().status });
    }
  }
}
