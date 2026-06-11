import { Component, input, output, computed } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { ChipModule } from 'primeng/chip';
import { AvatarModule } from 'primeng/avatar';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { ProjectTask } from '../../../core/types/domain.types';
import { PriorityBadgeComponent } from '../priority-badge/priority-badge.component';
import { MOCK_PROJECTS, MOCK_SPRINTS } from '../../../core/mocks/mock-data';

@Component({
  selector: 'app-task-list-item',
  standalone: true,
  imports: [ButtonModule, CheckboxModule, ChipModule, AvatarModule, DatePipe, FormsModule, PriorityBadgeComponent],
  template: `
    <div class="task-item">
      <p-checkbox
        [binary]="true"
        [(ngModel)]="task().status"
        (onChange)="toggleComplete()"
      />
      <span class="task-title" (click)="onViewDetail.emit(task().id)">{{ task().title }}</span>
      <app-priority-badge [priority]="task().priority" />
      @if (projectName(); as pn) {
        <p-chip [label]="pn" />
      }
      @if (sprintName(); as sn) {
        <p-chip [label]="sn" />
      }
      <p-chip
        [label]="(task().dueDate | date:'d MMM') ?? ''"
        [class.overdue]="isOverdue()"
      />
      @if (task().assigneeId) {
        <p-avatar
          [label]="assigneeName()[0]"
          size="normal"
        />
      }
    </div>
  `,
  styles: [`
    .task-item { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; background: #fff; border-radius: 6px; }
    .task-title { flex: 1; font-size: 0.875rem; color: #1a1a2e; cursor: pointer; }
    .task-title:hover { color: #8454D1; }
    .overdue { background: #dc2626 !important; color: #fff !important; }
  `]
})
export class TaskListItemComponent {
  readonly task = input.required<ProjectTask>();
  readonly onComplete = output<string>();
  readonly onViewDetail = output<string>();

  readonly projectName = () => MOCK_PROJECTS.find(p => p.id === this.task().projectId)?.name;
  readonly sprintName = () => this.task().sprintId ? MOCK_SPRINTS.find(s => s.id === this.task().sprintId)?.name : undefined;
  readonly isOverdue = () => {
    const dd = this.task().dueDate;
    return !!dd && new Date(dd) < new Date() && this.task().status !== 'DONE' && this.task().status !== 'CANCELLED';
  };
  readonly assigneeName = computed(() => this.task().assigneeId ?? '?');

  toggleComplete(): void {
    this.onComplete.emit(this.task().id);
  }
}
