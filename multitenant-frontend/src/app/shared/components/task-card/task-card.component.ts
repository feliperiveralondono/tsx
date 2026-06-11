import { Component, input, output, computed, inject, HostBinding } from '@angular/core';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { ChipModule } from 'primeng/chip';
import { TooltipModule } from 'primeng/tooltip';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';
import { DatePipe } from '@angular/common';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { ConfirmationService } from 'primeng/api';
import { ApiService } from '../../../core/services/api.service';
import type { ProjectTask, TaskStatus, ProjectRole } from '../../../core/types/domain.types';
import { MOCK_USERS_LIST, MOCK_ATTACHMENTS } from '../../../core/mocks/mock-data';
import { PriorityBadgeComponent } from '../priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { permissions } from '../../../core/utils/permissions';
import { labelStyle, labelName } from '../../../core/utils/label-utils';

const TYPE_CONFIG: Record<string, { severity: 'success' | 'info' | 'secondary' | 'warn' | 'danger' | 'contrast'; icon: string }> = {
  USER_STORY: { severity: 'success', icon: 'pi pi-book' },
  BUG: { severity: 'danger', icon: 'pi pi-bug' },
  SPIKE: { severity: 'warn', icon: 'pi pi-bolt' },
  TASK: { severity: 'secondary', icon: 'pi pi-check-square' },
};

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [
    CardModule, TagModule, BadgeModule, AvatarModule, ChipModule,
    TooltipModule, ButtonModule, MenuModule, DatePipe,
    DragDropModule, PriorityBadgeComponent,
  ],
  template: `
    <div
      class="task-card"
      [class.cancelled]="task().status === 'CANCELLED'"
      [class.overdue]="isOverdue()"
      [class.done-animation]="justCompleted()"
      cdkDrag
      [cdkDragDisabled]="!canDrag() || task().status === 'CANCELLED'"
    >
      <!-- Drag handle -->
      @if (canDrag() && task().status !== 'CANCELLED') {
        <div class="drag-handle" cdkDragHandle>
          <i class="pi pi-bars"></i>
        </div>
      }

      <div class="card-body" (click)="viewDetail()">
        <!-- Type badge -->
        <div class="card-header">
          <p-tag
            [value]="task().taskType"
            [severity]="TYPE_CONFIG[task().taskType]?.severity"
            [icon]="TYPE_CONFIG[task().taskType]?.icon"
            styleClass="type-tag"
          />
          @if (task().externalTicketId) {
            <i
              class="pi pi-link external-link"
              [pTooltip]="'Ticket: ' + task().externalTicketId"
              tooltipPosition="top"
            ></i>
          }
        </div>

        <!-- Title -->
        <h4
          class="task-title"
          [pTooltip]="task().title"
          tooltipPosition="top"
        >{{ task().title }}</h4>

        <!-- Description -->
        @if (task().description) {
          <p class="task-desc">{{ task().description }}</p>
        }

        <!-- Labels -->
        @if (task().labels.length > 0) {
          <div class="task-labels">
            @for (label of task().labels; track label) {
              <span class="label-chip" [style.background]="labelStyle(label).background" [style.color]="labelStyle(label).color">{{ labelName(label) }}</span>
            }
          </div>
        }

        <!-- Meta info: priority, progress %, due date -->
        <div class="task-meta-row">
          <app-priority-badge [priority]="task().priority" />
          @if (progressPct() !== null) {
            <span class="meta-pct" [class.pct-over]="progressPct()! >= 100">{{ progressPct() }}%</span>
          }
          @if (task().dueDate) {
            <span class="meta-due">{{ task().dueDate | date:'d MMM' }}</span>
          }
        </div>

        <!-- Footer -->
        <div class="task-footer">
          @if (progressPct() !== null) {
            <div class="progress-wrap" [pTooltip]="(task().totalTimeSpentMinutes ?? 0) + ' min / ' + ((task().estimatedHours ?? 0) * 60) + ' min'">
              <div class="progress-bar">
                <div class="progress-fill" [style.width.%]="progressPct()!"></div>
              </div>
            </div>
          }

          @if (task().storyPoints) {
            <p-badge [value]="task().storyPoints" severity="info" />
          }

          @if (task().assigneeId) {
          <p-avatar
            [label]="assigneeName().charAt(0)"
            size="normal"
            [pTooltip]="assigneeName()"
            tooltipPosition="top"
          />
          }

          @if (attachmentCount() > 0) {
            <span class="footer-chip">📎 {{ attachmentCount() }}</span>
          }

          @if (task().externalTicketId) {
            <span class="footer-chip">🔗</span>
          }
        </div>
      </div>

      <!-- Context menu -->
      <button
        pButton
        icon="pi pi-ellipsis-v"
        class="p-button-text p-button-sm menu-btn"
        (click)="menu.toggle($event)"
      ></button>
      <p-menu #menu [model]="menuItems()" [popup]="true" />
    </div>
  `,
  styles: [`
    .task-card {
      position: relative;
      background: #fff;
      border-radius: 8px;
      padding: 0.75rem;
      display: flex;
      gap: 0.5rem;
      cursor: pointer;
      transition: box-shadow 0.15s, transform 0.15s;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    }
    .task-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .task-card.cancelled { opacity: 0.5; }
    .task-card.cancelled .task-title { text-decoration: line-through; }
    .task-card.overdue { border-left: 3px solid #dc2626; }
    .task-card.done-animation {
      animation: donePulse 0.5s ease-in-out;
    }
    @keyframes donePulse {
      0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(16,185,129,0.4); }
      50% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(16,185,129,0); }
      100% { transform: scale(1); }
    }

    .drag-handle {
      cursor: grab;
      display: flex;
      align-items: center;
      color: #CCC;
      padding: 0 0.25rem;
      flex-shrink: 0;
    }
    .drag-handle:active { cursor: grabbing; }

    .card-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.25rem; }
    .card-header { display: flex; align-items: center; gap: 0.25rem; flex-wrap: wrap; }
    .type-tag { font-size: 0.7rem; }
    .external-link { font-size: 0.75rem; color: #8B8799; cursor: help; }
    .task-title { font-size: 0.8125rem; font-weight: 600; color: #1a1a2e; margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.3; }
    .task-desc { font-size: 0.75rem; color: #B0B0B0; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .task-footer { display: flex; align-items: center; gap: 0.375rem; flex-wrap: wrap; margin-top: 0.25rem; }
    .footer-chip { font-size: 0.6875rem; color: #8B8799; background: #F5F5F5; padding: 0.125rem 0.375rem; border-radius: 4px; }
    .task-labels { display: flex; flex-wrap: wrap; gap: 0.25rem; margin-top: 0.125rem; }
    .label-chip { font-size: 0.625rem; padding: 0.0625rem 0.375rem; border-radius: 3px; font-weight: 600; line-height: 1.4; }
    .task-meta-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.125rem; }
    .meta-pct { font-size: 0.6875rem; font-weight: 700; color: var(--brand-primary, #534AB7); }
    .meta-pct.pct-over { color: var(--brand-error, #DC2626); }
    .meta-due { font-size: 0.6875rem; color: var(--neutral-500, #8B8799); }
    .progress-wrap { display: flex; align-items: center; gap: 4px; }
    .progress-bar { width: 36px; height: 4px; background: #E5E7EB; border-radius: 2px; overflow: hidden; }
    .progress-fill { height: 100%; background: var(--brand-primary, #534AB7); border-radius: 2px; transition: width 0.3s; }
    .menu-btn { position: absolute; top: 0.25rem; right: 0.25rem; }
  `]
})
export class TaskCardComponent {
  readonly task = input.required<ProjectTask>();
  readonly canDrag = input(false);
  readonly userProjectRole = input<ProjectRole | null>(null);
  readonly onViewDetail = output<string>();
  readonly onStatusChange = output<TaskStatus>();
  readonly onDelete = output<string>();

  private readonly confirmationService = inject(ConfirmationService);
  private readonly api = inject(ApiService);

  readonly TYPE_CONFIG = TYPE_CONFIG;
  readonly labelStyle = labelStyle;
  readonly labelName = labelName;

  readonly assigneeName = computed(() => {
    const id = this.task().assigneeId;
    if (!id) return '';
    const user = MOCK_USERS_LIST.find(u => u.userId === id);
    return user?.fullName ?? id;
  });

  readonly attachmentCount = computed(() =>
    MOCK_ATTACHMENTS.filter(a => a.taskId === this.task().id).length,
  );

  readonly isOverdue = computed(() => {
    const t = this.task();
    return !!t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'DONE' && t.status !== 'CANCELLED';
  });

  readonly justCompleted = computed(() => this.task().status === 'DONE');

  readonly progressPct = computed<number | null>(() => {
    const t = this.task();
    if (t.estimationType !== 'ESTIMATED_HOURS' || !t.estimatedHours || t.estimatedHours <= 0 || !t.totalTimeSpentMinutes) return null;
    return Math.min(100, Math.round((t.totalTimeSpentMinutes / (t.estimatedHours * 60)) * 100));
  });

  readonly chipSeverity = computed(() => {
    if (this.isOverdue()) return 'danger';
    if (this.task().status === 'DONE' || this.task().status === 'CANCELLED') return 'secondary';
    return 'info';
  });



  readonly canEdit = computed(() => {
    const role = this.userProjectRole();
    return role === 'PM' || role === 'PO';
  });

  readonly menuItems = computed(() => {
    const items: any[] = [
      { label: 'Ver Detalle', icon: 'pi pi-eye', command: () => this.viewDetail() },
      { label: 'Asignar', icon: 'pi pi-user', command: () => {} },
    ];

    if (this.canEdit()) {
      items.push({ separator: true });
      items.push({
        label: 'Cambiar Estado',
        icon: 'pi pi-sync',
        items: ['BACKLOG', 'TODO', 'IN_PROGRESS', 'QA', 'DONE', 'CANCELLED']
          .filter(s => s !== this.task().status)
          .map(s => ({
            label: s,
            command: () => this.onStatusChange.emit(s as TaskStatus),
          })),
      });
      items.push({
        label: 'Eliminar',
        icon: 'pi pi-trash',
        command: () => this.confirmDelete(),
      });
    }

    return items;
  });

  viewDetail(): void {
    this.onViewDetail.emit(this.task().id);
  }

  confirmDelete(): void {
    this.confirmationService.confirm({
      message: `¿Eliminar la tarea "${this.task().title}"?`,
      header: 'Confirmar eliminación',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.api.deleteTask(this.task().id).subscribe({
          next: () => this.onDelete.emit(this.task().id),
          error: () => console.error('Error al eliminar la tarea'),
        });
      },
    });
  }
}
