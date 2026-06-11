import { Component, input, output } from '@angular/core';
import { TaskDetailComponent } from '../../../pages/task-detail/task-detail.component';
import type { ProjectTask } from '../../../core/types/domain.types';

@Component({
  selector: 'app-task-detail-dialog',
  standalone: true,
  imports: [TaskDetailComponent],
  templateUrl: './task-detail-dialog.component.html',
  styleUrl: './task-detail-dialog.component.scss',
})
export class TaskDetailDialogComponent {
  readonly visible = input(false);
  readonly taskId = input<string | null>(null);

  readonly onCancel = output<void>();
  readonly onTaskUpdated = output<ProjectTask>();
  readonly onDeleteTask = output<string>();

  close(): void {
    this.onCancel.emit();
  }
}
