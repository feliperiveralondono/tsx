import { Component, inject, input, output, signal, computed, DestroyRef, effect } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { catchError, switchMap, map } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { permissions } from '../../core/utils/permissions';
import { labelStyle, labelName, encodeLabel, LABEL_PALETTE } from '../../core/utils/label-utils';
import { MOCK_USERS_LIST } from '../../core/mocks/mock-users';
import type { ProjectTask, TaskStatus, ProjectMember, TaskTimeEntry } from '../../core/types/domain.types';

interface ActivityEntry {
  id: string;
  user: string;
  action: string;
  newValue: string;
  timestamp: string;
  isComment: boolean;
}
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { AssignTaskDialogComponent } from '../../shared/dialogs/assign-task-dialog/assign-task-dialog.component';
import { ConvertToUserStoryDialogComponent } from '../../shared/dialogs/convert-to-user-story-dialog/convert-to-user-story-dialog.component';
import { Editor } from 'primeng/editor';



@Component({
  selector: 'app-task-detail',
  standalone: true,
  styleUrls: ['./task-detail.component.scss'],
  imports: [
    DatePipe, DecimalPipe, FormsModule, RouterModule,
    PageHeaderComponent, PriorityBadgeComponent, StatusBadgeComponent,
    AssignTaskDialogComponent, ConvertToUserStoryDialogComponent, Editor,
  ],
  template: `
    <div class="task-detail-root">
      @if (isLoading()) {
        <div class="task-loading">Cargando tarea&hellip;</div>
      } @else {

        <nav class="task-breadcrumb">
          <a [routerLink]="'/admin/scrum/projects'">Proyectos</a>
          <span class="sep">/</span>
          <a [routerLink]="'/admin/scrum/projects/' + (task()?.projectId)">{{ projectName() }}</a>
          <span class="sep">/</span>
          <span class="crumb-current">{{ task()?.title ?? 'Tarea' }}</span>
        </nav>

        <div class="task-layout">

          <div>

            @if (isEditing()) {
              <input
                type="text"
                [ngModel]="task()!.title"
                (ngModelChange)="editedTitle.set($event)"
                (blur)="saveTitle()"
                (keydown.escape)="isEditing.set(false)"
                (keydown.enter)="saveTitle()"
                class="task-title-edit"
              />
            } @else {
              <h1 class="task-title" (click)="canEdit() && startEdit()">{{ task()!.title }}</h1>
            }

            <div class="task-meta-row">
              <span class="task-badge task-badge--task"
                [style.background]="typeBg(task()!.taskType)"
                [style.color]="typeColor(task()!.taskType)"
                (click)="canEdit() && cycleTaskType()">
                {{ task()!.taskType }}
              </span>

              <select [ngModel]="selectedStatus()" (ngModelChange)="onStatusChange($event)"
                class="task-status-select">
                @for (s of allowedTransitions(); track s) {
                  <option [value]="s">{{ statusLabel(s) }}</option>
                }
              </select>

              <span class="task-badge"
                [class.task-badge--baja]="task()?.priority === 'LOW'"
                [class.task-badge--media]="task()?.priority === 'MEDIUM'"
                [class.task-badge--alta]="task()?.priority === 'HIGH'"
                [class.task-badge--critica]="task()?.priority === 'CRITICAL'">
                {{ priorityLabel(task()!.priority) }}
              </span>
            </div>

            <div class="task-tabs">
              @for (tab of TABS; track tab.value) {
                <div class="task-tab" [class.active]="activeTabIndex() === tab.value"
                  (click)="activeTabIndex.set(tab.value)">
                  {{ tab.label }}
                  @if (tab.value === '1' && subtasks().length > 0) {
                    <span class="tab-badge">{{ subtasks().length }}</span>
                  }
                  @if (tab.value === '2' && attachments().length > 0) {
                    <span class="tab-badge">{{ attachments().length }}</span>
                  }
                  @if (tab.value === '3' && activities().length > 0) {
                    <span class="tab-badge">{{ activities().length }}</span>
                  }
                </div>
              }
            </div>

            @if (activeTabIndex() === '0') {
              @if (isEditingDesc()) {
                <p-editor [(ngModel)]="editedDesc" [modules]="editorModules" [style]="{'height':'250px'}" />
                <div style="display:flex;gap:8px;margin-bottom:22px;">
                  <button class="btn-edit" (click)="saveDesc()">
                    <i class="pi pi-check"></i> Guardar
                  </button>
                  <button class="btn-edit" (click)="isEditingDesc.set(false)" style="border-color:var(--surface-300);color:var(--text-color-secondary);">
                    <i class="pi pi-times"></i> Cancelar
                  </button>
                </div>
              } @else {
                <div class="desc-body" [innerHTML]="sanitizedDesc()"></div>
                @if (canEdit()) {
                  <button class="btn-edit" (click)="startEditDesc()">
                    <i class="pi pi-pencil"></i> Editar
                  </button>
                }
              }
            }

            @if (activeTabIndex() === '1') {
              <div class="subtasks-panel" style="margin-top:0;">
                <div class="subtasks-header">
                  <span class="sub-label">Subtareas</span>
                  @if (subtasks().length > 0) {
                    <span class="sub-count">{{ doneSubtasks() }}/{{ subtasks().length }}</span>
                  }
                </div>
                @if (subtasks().length > 0) {
                  <div class="prog-track">
                    <div class="prog-fill" [style.width.%]="subtaskProgress()"></div>
                  </div>
                }
                @for (st of subtasks(); track st.id) {
                  <div class="sub-item" [class.completed]="st.status === 'DONE'">
                    <div class="chk" [class.done]="st.status === 'DONE'" (click)="toggleSubtask(st)">
                      @if (st.status === 'DONE') {
                        <i class="pi pi-check"></i>
                      }
                    </div>
                    <span class="sub-title">{{ st.title }}</span>
                    @if (canEdit()) {
                      <select class="sub-assignee" [ngModel]="st.assigneeId" (ngModelChange)="st.assigneeId = $event; updateSubtaskAssignee(st)">
                        <option [ngValue]="null">Sin asignar</option>
                        @for (m of members(); track m.userId) {
                          <option [ngValue]="m.userId">{{ getUserName(m.userId) }}</option>
                        }
                      </select>
                      <button class="sub-convert-btn" (click)="convertToIndependent(st)" title="Convertir a tarea independiente">
                        <i class="pi pi-external-link"></i>
                      </button>
                    }
                  </div>
                }
                @if (subtasks().length === 0) {
                  <div style="font-size:13px;padding:16px 0;text-align:center;color:var(--text-color-secondary);opacity:0.6;">Sin subtareas</div>
                }
                @if (canEdit()) {
                  <div class="sub-new-row">
                    <input type="text" [(ngModel)]="newSubtaskTitle" placeholder="Nueva subtarea&hellip;" (keydown.enter)="addSubtask()" class="sub-input" />
                    <button class="sub-add-btn" (click)="addSubtask()">A&ntilde;adir</button>
                  </div>
                }
              </div>
            }

            @if (activeTabIndex() === '2') {
              <div style="padding:8px 0;display:flex;flex-direction:column;gap:12px;min-height:200px;">
                @for (att of attachments(); track att.id) {
                  <div style="display:flex;align-items:center;gap:12px;font-size:13px;color:var(--text-color-secondary);padding:6px 0;">
                    <i class="pi pi-file" style="color:var(--surface-400);"></i>
                    <span style="flex:1;">{{ att.originalName }}</span>
                    <span style="font-size:12px;color:var(--surface-400);">{{ (att.sizeBytes / 1024).toFixed(1) }} KB</span>
                    <button (click)="downloadAttachment(att.id)"
                      style="background:transparent;border:none;cursor:pointer;color:var(--text-color-secondary);">
                      <i class="pi pi-download"></i>
                    </button>
                  </div>
                }
                @if (attachments().length === 0) {
                  <p style="font-size:13px;text-align:center;padding:24px 0;color:var(--surface-400);">Sin adjuntos</p>
                }
              </div>
            }

            @if (activeTabIndex() === '3') {
              <div class="activity-section">
                <div class="act-title">Actividad reciente</div>
                @if (totalLoggedMinutes() > 0) {
                  <div style="margin-bottom:12px;padding:8px 12px;border-radius:8px;font-size:13px;font-weight:600;background:var(--surface-50);color:var(--text-color-secondary);">
                    Tiempo total registrado: {{ totalLoggedMinutes() >= 60 ? (totalLoggedMinutes() / 60 | number:'1.0-1') + 'h' : '' }} {{ totalLoggedMinutes() % 60 }}m
                    @if (consumedPercentage() !== null) {
                      <span> &middot; {{ consumedPercentage() }}% consumido del estimado ({{ task()?.estimatedHours }}h)</span>
                    }
                  </div>
                }
                <div class="act-list">
                  @for (entry of activities(); track entry.id) {
                    <div class="act-item">
                      <div class="act-avatar">{{ entry.user[0] }}</div>
                      <div>
                        <div class="act-text">
                          <strong>{{ entry.user }}</strong>
                          <span> {{ entry.action }} </span>
                          @if (entry.newValue) {
                            <strong>{{ entry.newValue }}</strong>
                          }
                        </div>
                        <div class="act-time">{{ entry.timestamp | date:'short' }}</div>
                      </div>
                    </div>
                  }
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px;">
                  <textarea [(ngModel)]="newComment" rows="2" placeholder="A&ntilde;adir comentario&hellip;"
                    class="desc-editor" style="min-height:60px;margin-bottom:0;"></textarea>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <div style="display:flex;align-items:center;gap:4px;font-size:13px;color:var(--text-color-secondary);">
                      <i class="pi pi-clock" style="font-size:12px;"></i>
                      <input type="number" min="0" [(ngModel)]="timeSpentMinutes" placeholder="min" style="width:64px;padding:4px 6px;border:1px solid var(--surface-200);border-radius:6px;font-size:12px;outline:none;background:transparent;color:var(--text-color);" />
                      <span style="font-size:12px;">min</span>
                    </div>
                    <button class="btn-edit" (click)="addComment()" [disabled]="!newComment()">Comentar</button>
                  </div>
                </div>
              </div>
            }

          </div>

          <div>
            <div class="detail-card">

              <div class="detail-section">
                <div class="section-label">Asignaci&oacute;n</div>
                <div class="assignee-row">
                  <div class="assignee-info">
                    @if (task()!.assigneeId) {
                      <div class="av-filled">{{ assigneeName()[0] }}</div>
                      <span class="assignee-text">{{ assigneeName() }}</span>
                    } @else {
                      <div class="av-empty"><i class="pi pi-user"></i></div>
                      <span class="assignee-text">Sin asignar</span>
                    }
                  </div>
                  @if (canAssign()) {
                    <button class="btn-panel-sm" (click)="showAssignDialog.set(true)">Cambiar</button>
                  }
                </div>
              </div>

              <div class="detail-section">
                <div class="section-label">Clasificaci&oacute;n</div>

                @if (canEdit()) {

                  <div class="field-group">
                    <span class="field-label">Prioridad</span>
                    <div class="field-select">
                      <div class="field-select-inner">
                        <span>{{ priorityLabel(editedPriority()) }}</span>
                      </div>
                      <select [(ngModel)]="editedPriority" (ngModelChange)="savePriority($event)"
                        style="border:none;background:transparent;font-size:13px;color:var(--text-color);outline:none;cursor:pointer;">
                        @for (opt of PRIORITY_OPTIONS; track opt.value) {
                          <option [value]="opt.value">{{ opt.label }}</option>
                        }
                      </select>
                    </div>
                  </div>

                  <div class="field-group">
                    <span class="field-label">Estimaci&oacute;n</span>
                    <div class="flex gap-2 mb-2">
                      <button type="button"
                        (click)="editedEstimationType.set('STORY_POINTS'); saveEstimation()"
                        class="flex-1 px-2 py-1 text-xs font-medium rounded-lg transition-all"
                        [style]="editedEstimationType() === 'STORY_POINTS' ? 'background:var(--brand-primary);color:white;' : 'background:var(--surface-card);color:var(--neutral-600);border:1px solid var(--neutral-200);'"
                      >Story Points</button>
                      <button type="button"
                        (click)="editedEstimationType.set('ESTIMATED_HOURS'); saveEstimation()"
                        class="flex-1 px-2 py-1 text-xs font-medium rounded-lg transition-all"
                        [style]="editedEstimationType() === 'ESTIMATED_HOURS' ? 'background:var(--brand-primary);color:white;' : 'background:var(--surface-card);color:var(--neutral-600);border:1px solid var(--neutral-200);'"
                      >Horas</button>
                    </div>
                    @if (editedEstimationType() === 'STORY_POINTS') {
                      <div class="field-select" style="flex-direction:column;gap:6px;">
                        <input type="range" [(ngModel)]="editedStoryPoints" min="0" max="21" step="1" (change)="saveStoryPoints()"
                          style="accent-color:#534AB7;width:100%;" />
                        <input type="number" [(ngModel)]="editedStoryPoints" min="0" max="21" (blur)="saveStoryPoints()"
                          style="width:100%;border:none;background:transparent;font-size:13px;outline:none;text-align:center;color:var(--text-color);" />
                      </div>
                    }
                    @if (editedEstimationType() === 'ESTIMATED_HOURS') {
                      <div class="field-select" style="flex-direction:column;gap:6px;">
                        <input type="number" [(ngModel)]="editedEstimatedHours" min="0" step="0.5" (blur)="saveEstimatedHours()"
                          style="width:100%;border:1px solid var(--surface-200);border-radius:6px;padding:6px 10px;font-size:13px;outline:none;background:transparent;color:var(--text-color);" placeholder="Horas estimadas" />
                      </div>
                    }
                  </div>

                  <div class="field-group">
                    <span class="field-label">Fecha inicio</span>
                    <input type="date" [ngModel]="editedStartDateStr()" (ngModelChange)="editedStartDateStr.set($event); onStartDateChange()" class="field-date" style="width:100%;" />
                  </div>

                  <div class="field-group">
                    <span class="field-label">Vencimiento</span>
                    <input type="date" [ngModel]="editedDueDateStr()" (ngModelChange)="editedDueDateStr.set($event); onDueDateChange()" class="field-date" style="width:100%;" />
                  </div>

                  <div class="field-group">
                    <span class="field-label">Etiquetas</span>
                    <div class="tags-row">
                      @for (label of editedLabels(); track label) {
                        <span class="tag-chip" [style.background]="labelStyle(label).background" [style.color]="labelStyle(label).color" [style.borderColor]="labelStyle(label).borderColor" style="border:1px solid;">
                          {{ labelName(label) }}
                          <button (click)="removeLabel(label)" style="background:none;border:none;cursor:pointer;color:inherit;padding:0;line-height:1;">&times;</button>
                        </span>
                      }
                      <div class="flex items-center gap-1">
                        <input type="text" #labelInput placeholder="Nueva etiqueta + Enter" (keydown.enter)="addLabel(labelInput.value); labelInput.value = ''"
                          style="flex:1;min-width:80px;border:1px solid var(--surface-200);border-radius:6px;padding:3px 8px;font-size:11px;outline:none;background:transparent;color:var(--text-color);" />
                      </div>
                    </div>
                    <div class="flex gap-1 mt-1 flex-wrap">
                      @for (c of LABEL_PALETTE; track c) {
                        <span class="inline-block w-4 h-4 rounded-full cursor-pointer border"
                          [style.background]="c"
                          [class.ring-2]="c === selectedLabelColor()"
                          style="border-color:var(--surface-300);"
                          (click)="selectLabelColor(c)"
                          title="Usar este color"></span>
                      }
                    </div>
                  </div>

                } @else {
                  <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
                    <span class="task-badge"
                      [class.task-badge--baja]="task()?.priority === 'LOW'"
                      [class.task-badge--media]="task()?.priority === 'MEDIUM'"
                      [class.task-badge--alta]="task()?.priority === 'HIGH'"
                      [class.task-badge--critica]="task()?.priority === 'CRITICAL'">
                      {{ priorityLabel(task()!.priority) }}
                    </span>
                    @if (task()!.estimationType === 'STORY_POINTS' && task()!.storyPoints) {
                      <span class="task-badge" style="background:var(--surface-100);color:var(--text-color-secondary);">{{ task()!.storyPoints }} SP</span>
                    }
                    @if (task()!.estimationType === 'ESTIMATED_HOURS' && task()!.estimatedHours) {
                      <span class="task-badge" style="background:var(--surface-100);color:var(--text-color-secondary);">{{ task()!.estimatedHours }}h estimadas</span>
                    }
                    @for (label of task()!.labels; track label) {
                      <span class="tag-chip" [style.background]="labelStyle(label).background" [style.color]="labelStyle(label).color" [style.borderColor]="labelStyle(label).borderColor" style="border:1px solid;cursor:default;">
                        {{ labelName(label) }}
                      </span>
                    }
                    @if (task()!.dueDate) {
                      <span class="task-badge" style="background:var(--surface-100);color:var(--text-color-secondary);">
                        {{ task()!.dueDate | date:'d MMM yyyy' }}
                      </span>
                    }
                  </div>
                }
              </div>

              <div class="detail-section">
                <div class="section-label">Sprint / Proyecto</div>
                <div class="sprint-item">
                  <div class="sprint-name">
                    <i class="pi pi-calendar" style="color:var(--surface-400);flex-shrink:0;"></i>
                    <span>{{ sprintName() || 'Sin sprint' }}</span>
                  </div>
                  @if (sprintName()) {
                    <button class="btn-sprint-link" (click)="goToBoard()">Ver Tablero</button>
                  }
                </div>
                <div class="sprint-item">
                  <div class="sprint-name">
                    <i class="pi pi-folder" style="color:var(--surface-400);flex-shrink:0;"></i>
                    <span>{{ projectName() }}</span>
                  </div>
                  <button class="btn-sprint-link" (click)="goToProject()">Ver Proyecto</button>
                </div>
              </div>

              @if (task()!.externalTicketId) {
                <div class="detail-section">
                  <div class="section-label">HelpDesk</div>
                  <div class="sprint-item">
                    <div class="sprint-name">
                      <i class="pi pi-link" style="color:var(--surface-400);flex-shrink:0;"></i>
                      <span>{{ task()!.externalTicketId }}</span>
                    </div>
                  </div>
                  @if (task()!.isUserStory) {
                    <div style="margin-top:8px;">
                      <span class="task-badge" style="background:var(--brand-success-light);color:var(--brand-success);">Historia de Usuario</span>
                    </div>
                  }
                </div>
              }

              @if (!task()!.isUserStory && canConvert()) {
                <div class="detail-section">
                  <button (click)="showConvertDialog.set(true)"
                    class="btn-panel-sm" style="width:100%;text-align:center;padding:8px;">
                    Convertir a Historia de Usuario
                  </button>
                </div>
              }

              @if (canEdit()) {
                <div class="detail-section">
                  <button (click)="confirmDeleteTask()"
                    class="btn-panel-sm" style="width:100%;text-align:center;padding:8px;background:var(--brand-error-light);color:var(--brand-error);border:1px solid var(--brand-error);">
                    Eliminar Tarea
                  </button>
                </div>
              }

              <div class="detail-section">
                <div class="section-label">Metadatos</div>
                <div class="meta-list">
                  <div class="meta-item">
                    <span class="meta-key">Reportado por</span>
                    <span class="meta-val">{{ reporterName() }}</span>
                  </div>
                  <div class="meta-item">
                    <span class="meta-key">Creado</span>
                    <span class="meta-val">{{ task()!.createdAt | date:'short' }}</span>
                  </div>
                  <div class="meta-item">
                    <span class="meta-key">Actualizado</span>
                    <span class="meta-val">{{ task()!.updatedAt | date:'short' }}</span>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      }
    </div>

    <app-assign-task-dialog
      [visible]="showAssignDialog()"
      [task]="task()!"
      (onCancel)="showAssignDialog.set(false)"
      (onAssigned)="onAssigned($event)"
    />
    <app-convert-to-user-story-dialog
      [visible]="showConvertDialog()"
      [task]="task()!"
      (onCancel)="showConvertDialog.set(false)"
      (onConverted)="onConverted($event)"
    />

  `,
})
export class TaskDetailComponent {
  readonly taskId = input.required<string>();
  readonly onTaskUpdated = output<ProjectTask>();
  readonly onDeleteTask = output<string>();
  readonly suppressNavigateOnDelete = input(false);

  readonly editorModules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      ['blockquote', 'code-block'],
      ['link'],
      ['clean']
    ]
  };

  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);

  readonly task = signal<ProjectTask | null>(null);
  readonly attachments = signal<any[]>([]);
  readonly isEditing = signal(false);
  readonly isEditingDesc = signal(false);
  readonly activeTabIndex = signal('0');
  readonly isLoading = signal(true);
  readonly editedTitle = signal('');
  readonly editedDesc = signal('');
  readonly selectedStatus = signal<TaskStatus>('TODO');
  readonly editedPriority = signal<any>('MEDIUM');
  readonly editedStoryPoints = signal<number | null>(null);
  readonly editedEstimationType = signal<'STORY_POINTS' | 'ESTIMATED_HOURS'>('STORY_POINTS');
  readonly editedEstimatedHours = signal<number | null>(null);
  readonly editedDueDate = signal<Date | null>(null);
  readonly editedDueDateStr = signal('');
  readonly editedStartDateStr = signal('');
  readonly editedLabels = signal<string[]>([]);
  readonly newSubtaskTitle = signal('');
  readonly newComment = signal('');
  readonly timeSpentMinutes = signal<number | null>(null);
  readonly timeEntries = signal<TaskTimeEntry[]>([]);
  readonly totalLoggedMinutes = computed(() =>
    this.timeEntries().reduce((sum, e) => sum + e.timeSpentMinutes, 0)
  );
  readonly consumedPercentage = computed<number | null>(() => {
    const t = this.task();
    if (t?.estimationType !== 'ESTIMATED_HOURS' || !t?.estimatedHours || t.estimatedHours <= 0) return null;
    const totalMinutes = this.totalLoggedMinutes();
    if (totalMinutes <= 0) return null;
    return Math.round((totalMinutes / (t.estimatedHours * 60)) * 100);
  });
  readonly activities = signal<ActivityEntry[]>([]);
  readonly members = signal<ProjectMember[]>([]);

  private readonly currentUser = this.authService.currentUser;
  private labelsLoaded = false;

  readonly labelStyle = labelStyle;
  readonly labelName = labelName;

  readonly showAssignDialog = signal(false);
  readonly showConvertDialog = signal(false);

  private readonly userNames: Record<string, string> = Object.fromEntries(
    MOCK_USERS_LIST.map(u => [u.userId, u.fullName]),
  );

  readonly TABS = [
    { label: 'Descripción', value: '0' },
    { label: 'Subtareas', value: '1' },
    { label: 'Adjuntos', value: '2' },
    { label: 'Actividad', value: '3' },
  ];

  readonly PRIORITY_OPTIONS = [
    { label: 'Baja', value: 'LOW' },
    { label: 'Media', value: 'MEDIUM' },
    { label: 'Alta', value: 'HIGH' },
    { label: 'Crítica', value: 'CRITICAL' },
  ];

  readonly TYPE_OPTIONS = ['TASK', 'USER_STORY', 'BUG', 'SPIKE'];

  readonly userProjectRole = computed(() => {
    const t = this.task();
    return t?.projectId ? this.authService.getProjectRole(t.projectId) : null;
  });

  readonly allowedTransitions = computed<TaskStatus[]>(() => {
    const t = this.task();
    return t ? permissions.getAllowedTaskTransitions(t.status) : [];
  });

  readonly canEdit = computed(() =>
    permissions.canMoveTask(this.authService.globalRole()!, this.userProjectRole()),
  );

  readonly canAssign = computed(() =>
    permissions.canAssignTask(this.authService.globalRole()!, this.userProjectRole()),
  );

  readonly canConvert = computed(() =>
    this.task()?.projectId != null && (this.authService.globalRole() === 'SUPER_ADMIN' || this.userProjectRole() === 'PM' || this.userProjectRole() === 'PO'),
  );

  readonly assigneeName = computed(() => this.task()?.assigneeId ?? '');

  readonly reporterName = computed(() => this.task()?.reporterId ?? '');

  readonly sprintName = signal<string | null>(null);

  readonly projectName = signal('—');

  readonly subtasks = signal<any[]>([]);

  readonly doneSubtasks = computed(() =>
    this.subtasks().filter((st: any) => st.status === 'DONE').length,
  );

  readonly subtaskProgress = computed(() => {
    const s = this.subtasks();
    return s.length ? Math.round((this.doneSubtasks() / s.length) * 100) : 0;
  });

  readonly sanitizedDesc = computed<SafeHtml>(() => {
    const desc = this.task()?.description ?? '';
    return this.sanitizer.bypassSecurityTrustHtml(desc);
  });

  constructor() {
    effect((onCleanup) => {
      const id = this.taskId();
      if (!id) return;
      const timer = setTimeout(() => {
        this.isLoading.set(true);
        this.api.getTaskById(id).pipe(
          switchMap(task => {
            const project$ = task.projectId
              ? this.api.getProjectById(task.projectId.toString()).pipe(
                  catchError(() => of(null)),
                )
              : of(null);
            const sprint$ = task.sprintId
              ? this.api.getSprintsByProject(task.projectId!.toString()).pipe(
                  catchError(() => of(null)),
                )
              : of(null);
            return of(task).pipe(
              switchMap(t =>
                project$.pipe(
                  switchMap(p => sprint$.pipe(
                    switchMap(sprints => {
                      const sprint = Array.isArray(sprints) ? sprints.find(s => s.id === t.sprintId) : null;
                      return of({ task: t, project: p, sprint });
                    }),
                  )),
                ),
              ),
              switchMap(r =>
                (r.task.projectId
                  ? this.api.getProjectMembers(r.task.projectId.toString()).pipe(
                      catchError(() => of([])),
                    )
                  : of([])
                ).pipe(map(members => ({ ...r, members }))),
              ),
            );
          }),
          catchError(() => of(null)),
          takeUntilDestroyed(this.destroyRef),
        ).subscribe(result => {
        if (result) {
          this.task.set(result.task);
          this.projectName.set(result.project?.name ?? String(result.task.projectId).slice(0, 8));
          this.sprintName.set(result.sprint?.name ?? null);
          this.selectedStatus.set(result.task.status as TaskStatus);
          this.editedPriority.set(result.task.priority);
          this.editedStoryPoints.set(result.task.storyPoints);
          this.editedEstimationType.set((result.task.estimationType ?? 'STORY_POINTS') as any);
          this.editedEstimatedHours.set(result.task.estimatedHours ?? null);
          this.editedLabels.set(result.task.labels ?? []);
          this.editedDueDateStr.set(result.task.dueDate ? result.task.dueDate.slice(0, 10) : '');
          this.dueDateLoaded = this.editedDueDateStr();
          this.editedStartDateStr.set(result.task.startDate ? result.task.startDate.slice(0, 10) : '');
          this.labelsLoaded = true;
          if (result.task.projectId) this.loadSubtasks(result.task.id);
          this.members.set((result as any).members ?? []);
          this.loadAttachments(result.task.id);
          this.loadTimeEntries(result.task.id);
          this.activities.set([]);
          this.addActivity('Sistema', 'creó la tarea', result.task.title, result.task.createdAt);
        }
        this.isLoading.set(false);
      });
      });
      onCleanup(() => clearTimeout(timer));
    });
  }

  private addActivity(user: string, action: string, newValue: string, timestamp?: string): void {
    this.activities.update(list => [...list, {
      id: 'act-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      user,
      action,
      newValue,
      timestamp: timestamp ?? new Date().toISOString(),
      isComment: false,
    }]);
  }

  startEdit(): void {
    if (!this.canEdit()) return;
    this.editedTitle.set(this.task()!.title);
    this.isEditing.set(true);
  }

  saveTitle(): void {
    const t = this.task();
    if (t && this.editedTitle().trim() && this.editedTitle().trim() !== t.title) {
      t.title = this.editedTitle().trim();
      this.task.set({ ...t });
      this.api.updateTask(t.id, { title: t.title }).pipe(
        takeUntilDestroyed(this.destroyRef),
      ).subscribe({
        error: (err) => console.error('Error saving title:', err),
      });
    }
    this.isEditing.set(false);
    this.onTaskUpdated.emit(this.task()!);
  }

  startEditDesc(): void {
    this.editedDesc.set(this.task()?.description ?? '');
    this.isEditingDesc.set(true);
  }

  saveDesc(): void {
    const t = this.task();
    if (!t) return;
    t.description = this.editedDesc();
    this.task.set({ ...t });
    this.api.updateTask(t.id, { description: t.description }).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      error: (err) => console.error('Error saving description:', err),
    });
    this.isEditingDesc.set(false);
    this.onTaskUpdated.emit(this.task()!);
  }

  cycleTaskType(): void {
    const t = this.task();
    if (!t) return;
    const types = this.TYPE_OPTIONS;
    const idx = types.indexOf(t.taskType);
    t.taskType = types[(idx + 1) % types.length] as any;
    this.task.set({ ...t });
    this.addActivity(
      this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
      'cambió tipo a',
      t.taskType,
    );
  }

  onStatusChange(newStatus: TaskStatus): void {
    const t = this.task();
    if (!t) return;
    const oldStatus = t.status;
    if (newStatus === 'DONE' || oldStatus === 'DONE') {
      const isComplete = newStatus === 'DONE';
      if (!confirm(isComplete ? '¿Marcar como completada?' : '¿Reabrir esta tarea?')) return;
    }
    this.api.moveTask(t.id, newStatus).pipe(
      catchError(() => of(null)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(updated => {
      if (updated) {
        t.status = newStatus;
        this.task.set({ ...t });
        this.addActivity(
          this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
          `cambió estado de ${this.statusLabel(oldStatus)} a`,
          this.statusLabel(newStatus),
        );
        this.onTaskUpdated.emit(this.task()!);
      }
    });
  }

  savePriority(value: any): void {
    const t = this.task();
    if (t && t.priority !== value) {
      const old = t.priority;
      t.priority = value;
      this.task.set({ ...t });
      this.api.updateTask(t.id, { priority: value }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
      this.addActivity(
        this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
        `cambió prioridad de ${this.priorityLabel(old)} a`,
        this.priorityLabel(value),
      );
    }
    this.onTaskUpdated.emit(this.task()!);
  }

  saveStoryPoints(): void {
    const t = this.task();
    if (t) {
      t.storyPoints = this.editedStoryPoints();
      this.task.set({ ...t });
      this.api.updateTask(t.id, { storyPoints: t.storyPoints }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }
    this.onTaskUpdated.emit(this.task()!);
  }

  saveEstimation(): void {
    const t = this.task();
    if (t) {
      t.estimationType = this.editedEstimationType();
      this.task.set({ ...t });
      this.api.updateTask(t.id, { estimationType: t.estimationType }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }
    this.onTaskUpdated.emit(this.task()!);
  }

  saveEstimatedHours(): void {
    const t = this.task();
    if (t) {
      t.estimatedHours = this.editedEstimatedHours();
      this.task.set({ ...t });
      this.api.updateTask(t.id, { estimatedHours: t.estimatedHours }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }
    this.onTaskUpdated.emit(this.task()!);
  }

  readonly LABEL_PALETTE = LABEL_PALETTE;
  readonly selectedLabelColor = signal('#6366f1');

  selectLabelColor(c: string): void {
    this.selectedLabelColor.set(c);
  }

  private dueDateLoaded = '';
  onDueDateChange(): void {
    const raw = this.editedDueDateStr();
    if (raw === this.dueDateLoaded) return;
    this.dueDateLoaded = raw;
    this.saveDueDate();
  }

  saveDueDate(): void {
    const t = this.task();
    if (!t) return;
    const raw = this.editedDueDateStr();
    if (raw) {
      t.dueDate = new Date(raw + 'T00:00:00').toISOString();
      this.task.set({ ...t });
      this.api.updateTask(t.id, { dueDate: raw }).pipe(
        takeUntilDestroyed(this.destroyRef),
      ).subscribe();
      const [y, m, d] = raw.split('-');
      this.addActivity(
        this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
        'actualizó fecha de vencimiento a',
        `${d}/${m}/${y}`,
      );
    } else {
      t.dueDate = null;
      this.task.set({ ...t });
      this.api.updateTask(t.id, { dueDate: null, clearDueDate: true } as any).pipe(
        takeUntilDestroyed(this.destroyRef),
      ).subscribe();
    }
    this.onTaskUpdated.emit(this.task()!);
  }

  private startDateLoaded = '';
  onStartDateChange(): void {
    const raw = this.editedStartDateStr();
    if (raw === this.startDateLoaded) return;
    this.startDateLoaded = raw;
    this.saveStartDate();
  }

  saveStartDate(): void {
    const t = this.task();
    if (!t) return;
    const raw = this.editedStartDateStr();
    if (raw) {
      t.startDate = new Date(raw + 'T00:00:00').toISOString();
      this.task.set({ ...t });
      this.api.updateTask(t.id, { startDate: raw }).pipe(
        takeUntilDestroyed(this.destroyRef),
      ).subscribe();
      const [y, m, d] = raw.split('-');
      this.addActivity(
        this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
        'actualizó fecha de inicio a',
        `${d}/${m}/${y}`,
      );
    } else {
      t.startDate = null;
      this.task.set({ ...t });
      this.api.updateTask(t.id, { startDate: null } as any).pipe(
        takeUntilDestroyed(this.destroyRef),
      ).subscribe();
    }
    this.onTaskUpdated.emit(this.task()!);
  }

  addLabel(val: string): void {
    const v = val?.trim();
    if (v && !this.editedLabels().includes(v)) {
      const encoded = encodeLabel(v, this.selectedLabelColor());
      this.editedLabels.update(l => [...l, encoded]);
      const t = this.task();
      if (t) {
        t.labels = this.editedLabels();
        this.task.set({ ...t });
        this.api.updateTask(t.id, { labels: t.labels }).pipe(
          takeUntilDestroyed(this.destroyRef),
        ).subscribe();
      }
    }
  }

  removeLabel(label: string): void {
    this.editedLabels.update(l => l.filter(x => x !== label));
    const t = this.task();
    if (t) {
      t.labels = this.editedLabels();
      this.task.set({ ...t });
      this.api.updateTask(t.id, { labels: t.labels }).pipe(
        takeUntilDestroyed(this.destroyRef),
      ).subscribe();
    }
  }

  toggleSubtask(st: any): void {
    const wasDone = st.status === 'DONE';
    st.status = wasDone ? 'TODO' : 'DONE';
    this.addActivity(
      this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
      wasDone ? 'marcó subtarea como pendiente' : 'completó subtarea',
      st.title,
    );
  }

  loadSubtasks(taskId: string): void {
    this.api.getTasksByProject(this.task()!.projectId!.toString()).pipe(
      map(tasks => tasks.filter(t => t.parentTaskId === taskId)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(list => this.subtasks.set(list));
  }

  addSubtask(): void {
    const title = this.newSubtaskTitle().trim();
    if (!title || !this.task()) return;
    const st: any = {
      id: 'task-' + Date.now(),
      title, status: 'TODO',
      projectId: this.task()!.projectId,
      parentTaskId: this.taskId(),
      sprintId: this.task()!.sprintId,
      assigneeId: null, reporterId: 'user-pm',
      description: '', priority: 'MEDIUM', taskType: 'TASK',
      storyPoints: null, dueDate: null, labels: [],
      externalTicketId: null, isUserStory: false,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      tenantId: this.authService.currentUser()?.tenantId ?? 'tenant-tsx',
    };
    this.subtasks.update(list => [...list, st]);
    this.newSubtaskTitle.set('');
    this.task.set({ ...this.task()! });
    this.addActivity(
      this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
      'añadió subtarea',
      title,
    );
  }

  private loadAttachments(taskId: string): void {
    this.api.getAttachments(taskId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (list) => this.attachments.set(list),
      error: () => this.attachments.set([]),
    });
  }

  private loadTimeEntries(taskId: string): void {
    this.api.getTaskTimeEntries(taskId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (list) => {
        this.timeEntries.set(list);
        for (const entry of list) {
          const user = entry.userId || 'Usuario';
          const h = entry.timeSpentMinutes;
          const label = h >= 60 ? (h / 60).toFixed(1) + 'h' : h + 'min';
          const comment = entry.comment || '';
          if (comment) {
            this.activities.update(a => [...a, {
              id: 'act-te-' + entry.id,
              user,
              action: 'registró ' + label + ' y comentó',
              newValue: comment,
              timestamp: entry.createdAt,
              isComment: true,
            }]);
          } else {
            this.activities.update(a => [...a, {
              id: 'act-te-' + entry.id,
              user,
              action: 'registró ' + label,
              newValue: '',
              timestamp: entry.createdAt,
              isComment: false,
            }]);
          }
        }
      },
      error: () => this.timeEntries.set([]),
    });
  }

  downloadAttachment(id: string): void {
    const att = this.attachments().find(a => a.id === id);
    if (!att) return;
    const taskId = this.task()?.id;
    if (!taskId) return;
    this.api.getAttachmentUrl(id, taskId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (res) => window.open(res.url, '_blank'),
      error: () => console.error('Error al descargar adjunto'),
    });
  }

  addComment(): void {
    const text = this.newComment().trim();
    if (!text) return;
    const user = this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario';
    this.activities.update(list => [...list, {
      id: 'act-' + Date.now(),
      user,
      action: 'comentó',
      newValue: text,
      timestamp: new Date().toISOString(),
      isComment: true,
    }]);
    this.newComment.set('');
    const mins = this.timeSpentMinutes();
    if (mins && mins > 0) {
      const taskId = this.task()?.id;
      if (taskId) {
        this.api.createTimeEntry(taskId, { timeSpentMinutes: mins, comment: text }).subscribe({
          next: (entry) => {
            this.timeEntries.update(list => [...list, entry]);
          },
          error: (err) => console.error('Error logging time:', err),
        });
      }
    }
    this.timeSpentMinutes.set(null);
  }

  statusLabel(status: TaskStatus): string {
    const map: Record<string, string> = {
      BACKLOG: 'Pendiente', TODO: 'Por hacer', IN_PROGRESS: 'En progreso',
      QA: 'QA', DONE: 'Completado', CANCELLED: 'Cancelado',
    };
    return map[status] ?? status;
  }

  goToProject(): void {
    const pid = this.task()?.projectId;
    if (pid) this.router.navigate(['/admin/scrum/projects', pid]);
  }

  goToBoard(): void {
    const sid = this.task()?.sprintId;
    const pid = this.task()?.projectId;
    if (sid && pid) {
      this.router.navigate(['/admin/scrum/projects', pid, 'board']);
    } else if (pid) {
      this.router.navigate(['/admin/scrum/projects', pid]);
    }
  }

  statusDotClass(status: TaskStatus): string {
    const map: Record<string, string> = {
      BACKLOG: 'status-dot--backlog',
      TODO: 'status-dot--todo',
      IN_PROGRESS: 'status-dot--progress',
      QA: 'status-dot--qa',
      DONE: 'status-dot--done',
      CANCELLED: 'status-dot--cancelled',
    };
    return map[status] ?? 'status-dot--backlog';
  }

  priorityBadgeClass(p: string): string {
    const map: Record<string, string> = {
      LOW: 'task-badge--priority-baja',
      MEDIUM: 'task-badge--priority-media',
      HIGH: 'task-badge--priority-alta',
      CRITICAL: 'task-badge--priority-alta',
    };
    return map[p] ?? 'task-badge--priority-media';
  }

  priorityLabel(p: string): string {
    const map: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', CRITICAL: 'Crítica' };
    return map[p] ?? p;
  }

  typeBg(type: string): string {
    const map: Record<string, string> = { USER_STORY: 'var(--brand-success-light)', BUG: 'var(--brand-error-light)', SPIKE: 'rgba(255,179,0,0.15)', TASK: '#EEEDFE' };
    return map[type] ?? '#EEEDFE';
  }

  typeColor(type: string): string {
    const map: Record<string, string> = { USER_STORY: 'var(--brand-success)', BUG: 'var(--brand-error)', SPIKE: 'var(--brand-warning)', TASK: '#3C3489' };
    return map[type] ?? '#3C3489';
  }

  onAssigned(userId: string): void {
    const t = this.task();
    if (!t) return;
    const oldAssignee = t.assigneeId;
    this.api.assignTask(t.id, userId).pipe(
      catchError(() => of(null)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(updated => {
      if (updated) {
        t.assigneeId = userId;
        this.task.set({ ...t });
        this.addActivity(
          this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
          oldAssignee ? 'reasignó tarea a' : 'asignó tarea a',
          userId,
        );
      }
      this.showAssignDialog.set(false);
    });
  }

  onConverted(task: ProjectTask): void {
    this.task.set(task);
    this.showConvertDialog.set(false);
  }

  confirmDeleteTask(): void {
    const task = this.task();
    if (!task) return;
    if (!confirm(`¿Eliminar la tarea "${task.title}"?`)) return;
    this.api.deleteTask(task.id).subscribe({
      next: () => {
        this.onDeleteTask.emit(task.id);
        if (!this.suppressNavigateOnDelete()) {
          this.router.navigate(['/admin/scrum/projects', task.projectId]);
        }
      },
      error: () => console.error('Error al eliminar la tarea'),
    });
  }

  getUserName(userId: string | null): string {
    return userId ? (this.userNames[userId] ?? userId) : 'Sin asignar';
  }

  convertToIndependent(st: any): void {
    if (!confirm(`¿Convertir "${st.title}" en tarea independiente?`)) return;
    st.parentTaskId = null;
    this.subtasks.update(list => list.filter(s => s.id !== st.id));
    this.api.updateTask(st.id, { parentTaskId: null }).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
    this.addActivity(
      this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
      'convirtió subtarea en tarea independiente',
      st.title,
    );
  }

  updateSubtaskAssignee(st: any): void {
    this.api.updateTask(st.id, { assigneeId: st.assigneeId }).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
    this.addActivity(
      this.currentUser()?.fullName ?? this.currentUser()?.email ?? 'Usuario',
      'asignó subtarea a',
      this.getUserName(st.assigneeId),
    );
  }
}
