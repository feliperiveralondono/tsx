import { Component, inject, input, signal, computed, DestroyRef, effect, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterModule, RouterLink } from '@angular/router';
import { DragDropModule, CdkDragDrop } from '@angular/cdk/drag-drop';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { DialogModule } from 'primeng/dialog';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TooltipModule } from 'primeng/tooltip';
import type { Project, ProjectTask, Sprint, ProjectMember, ProjectRole } from '../../core/types/domain.types';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { RoleBadgeComponent } from '../../shared/components/role-badge/role-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { GanttChartComponent } from '../../shared/components/gantt-chart/gantt-chart.component';
import { SprintCardComponent } from '../../shared/components/sprint-card/sprint-card.component';
import { InviteMemberDialogComponent } from '../../shared/dialogs/invite-member-dialog/invite-member-dialog.component';
import { CreateSprintDialogComponent } from '../../shared/dialogs/create-sprint-dialog/create-sprint-dialog.component';
import { CreateTaskDialogComponent } from '../../shared/dialogs/create-task-dialog/create-task-dialog.component';
import { CompleteSprintDialogComponent } from '../../shared/dialogs/complete-sprint-dialog/complete-sprint-dialog.component';
import { DeleteSprintDialogComponent } from '../../shared/dialogs/delete-sprint-dialog/delete-sprint-dialog.component';
import { TaskDetailDialogComponent } from '../../shared/dialogs/task-detail-dialog/task-detail-dialog.component';
import { MOCK_USERS_LIST } from '../../core/mocks/mock-data';
import { permissions } from '../../core/utils/permissions';
import { labelStyle, labelName } from '../../core/utils/label-utils';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule, DialogModule, ToastModule, SelectButtonModule, TooltipModule, DragDropModule,
    DatePipe, SlicePipe,
    PageHeaderComponent, RoleBadgeComponent, StatusBadgeComponent, EmptyStateComponent,
    GanttChartComponent, SprintCardComponent,
    InviteMemberDialogComponent, CreateSprintDialogComponent, CreateTaskDialogComponent,
    CompleteSprintDialogComponent, DeleteSprintDialogComponent, TaskDetailDialogComponent,
  ],
  providers: [MessageService],
  styles: [`
    .delete-icon-btn {
      background: none; border: none; cursor: pointer;
      padding: 0.25rem;
      border-radius: 6px;
      color: var(--c-muted, #8b8fa3);
      transition: color 0.15s, background 0.15s;
      display: inline-flex; align-items: center; justify-content: center;
      line-height: 1;
    }
    .delete-icon-btn:hover { color: var(--c-error, #dc2626); background: rgba(220,38,38,0.1); }
    .loading-overlay {
      position: fixed; inset: 0; z-index: 9999;
      background: var(--c-surface, #ffffff);
      display: flex; align-items: center; justify-content: center;
    }
    .loading-content {
      display: flex; flex-direction: column; align-items: center; gap: 2rem;
    }
    .loading-logo { width: 120px; height: auto; opacity: 0.9; }
    .loading-ring-wrap { position: relative; width: 120px; height: 120px; }
    .loading-ring-svg { width: 100%; height: 100%; transform: rotate(-90deg); }
    .ring-track { stroke: var(--c-border, rgba(0,0,0,0.06)); }
    .ring-bar { stroke: var(--c-primary, #6366f1); transition: stroke-dashoffset 0.4s ease; }
    .loading-pct {
      position: absolute; inset: 0;
      display: flex; align-items: center; justify-content: center;
      font-family: var(--font-body, 'DM Sans', system-ui, sans-serif);
      font-size: 1.75rem; font-weight: 700;
      color: var(--c-text, #1a1a2e);
    }
    .loading-text {
      font-family: var(--font-body, 'DM Sans', system-ui, sans-serif);
      font-size: 0.9rem; color: var(--c-muted, #8b8fa3); margin: 0;
    }
  `],
  template: `
    <p-toast />
    <div class="flex items-start justify-between">
      <div class="flex-1">
        <app-page-header [title]="project()?.name ?? 'Cargando…'" [showBreadcrumb]="true" />
        <div class="px-6">
          @if (project(); as p) {
            <p class="text-sm mt-1 mb-0" style="color:var(--c-muted);font-family:var(--font-body);">{{ p.description || 'Sin descripción' }}</p>
            <div class="flex gap-4 mt-1">
              <span class="text-xs px-2 py-0.5 rounded-md" style="background:var(--c-border);color:var(--c-muted);font-family:var(--font-body);">
                Inicio: {{ p.startDate ? (p.startDate | slice:0:10) : '—' }}
              </span>
              <span class="text-xs px-2 py-0.5 rounded-md" style="background:var(--c-border);color:var(--c-muted);font-family:var(--font-body);">
                Fin: {{ p.dueDate ? (p.dueDate | slice:0:10) : '—' }}
              </span>
            </div>
          }
        </div>
      </div>
      @if (canDeleteProject()) {
        <div class="pt-4 pr-6 relative">
          <button (click)="toggleProjectMenu()"
            class="p-1.5 rounded-lg transition-all hover:opacity-80"
            style="background:transparent;border:1px solid var(--c-border);cursor:pointer;">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color:var(--c-muted);">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01"/>
            </svg>
          </button>
          @if (showProjectMenu()) {
            <div class="absolute right-0 z-50 rounded-xl py-1.5 border shadow-sm min-w-[200px]" style="background:var(--c-surface);border-color:var(--c-border);top:calc(100% + 4px);font-family:var(--font-body);">
              <button (click)="deleteProject(); showProjectMenu.set(false)"
                class="w-full text-left px-3.5 py-2.5 text-sm font-medium rounded-lg transition-all hover:opacity-80 flex items-center gap-2.5"
                style="color:var(--c-error);background:transparent;border:none;cursor:pointer;">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
                Eliminar proyecto
              </button>
            </div>
            }
          </div>
        }
        </div>

    <div class="p-6">
      @if (loadError()) {
        <div class="rounded-xl p-6 border flex items-center gap-2" style="background:var(--surface-card);border-color:var(--surface-card-border);">
          <span class="text-sm" style="color:var(--c-error);">{{ loadError() }}</span>
        </div>
      } @else {

        <!-- Tab Navigation -->
        <div class="flex gap-1 border-b mb-6" style="border-color:var(--surface-card-border);">
          @for (tab of tabs(); track tab.value) {
            <button (click)="activeTab.set(tab.value)"
              class="px-4 py-2.5 text-sm font-semibold transition-all border-b-2"
              [style.border-color]="activeTab() === tab.value ? 'var(--brand-primary)' : 'transparent'"
              [style.color]="activeTab() === tab.value ? 'var(--brand-primary)' : 'var(--neutral-500)'"
              style="background:transparent;border-top:none;border-left:none;border-right:none;cursor:pointer;">
              {{ tab.label }}
            </button>
          }
        </div>

        <!-- TAB 3: Miembros -->
        <div [style.display]="activeTab() === '3' ? '' : 'none'" class="flex flex-col gap-5">
          @if (canManage()) {
            <div class="flex items-center justify-between flex-wrap gap-2">
              <h2 class="text-lg font-bold m-0" style="color:var(--neutral-700);">Miembros del equipo</h2>
              <button (click)="showInviteDialog.set(true)"
                class="px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
                style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
                <span class="flex items-center gap-1.5">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                  </svg>
                  Invitar miembro
                </span>
              </button>
            </div>
          }

          @if (members().length === 0) {
            <app-empty-state
              icon="pi pi-users"
              title="Sin miembros"
              description="Invita miembros al proyecto para colaborar"
              [actionLabel]="canManage() ? 'Invitar miembro' : null"
              (onAction)="showInviteDialog.set(true)"
            />
          } @else {
            <div class="rounded-xl border overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
              @for (member of members(); track member.userId) {
                <div class="flex items-center gap-3 px-4 py-2.5 border-b last:border-b-0" style="border-color:var(--surface-card-border);">
                  <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style="background:var(--brand-primary-light);color:var(--brand-primary);">
                    {{ memberName(member)[0] }}
                  </div>
                  <div class="flex-1 min-w-0">
                    <div class="text-sm font-medium truncate" style="color:var(--neutral-700);">{{ memberName(member) }}</div>
                    <div class="text-xs truncate" style="color:var(--neutral-500);">{{ memberEmail(member) }}</div>
                  </div>
                  <span class="text-xs font-semibold px-2 py-0.5 rounded-md"
                    style="background:var(--c-border);color:var(--neutral-500);">{{ member.projectRole }}</span>
                  @if (canManage()) {
                    <div class="relative">
                      <button (click)="toggleMemberMenu(member)"
                        class="p-1 rounded-lg transition-all hover:opacity-80"
                        style="background:transparent;border:1px solid transparent;cursor:pointer;">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color:var(--c-muted);">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01"/>
                        </svg>
                      </button>
                      @if (editingMember()?.userId === member.userId && showMemberMenu()) {
                        <div class="absolute right-0 z-50 rounded-xl py-1.5 border shadow-sm min-w-[180px]" style="background:var(--c-surface);border-color:var(--c-border);top:calc(100% + 4px);font-family:var(--font-body);">
                          @for (opt of ROLE_OPTIONS; track opt.value) {
                            <button (click)="changeMemberRole(member, opt.value)"
                              class="w-full text-left px-3.5 py-2 text-sm font-medium rounded-lg transition-all hover:opacity-80 flex items-center gap-2.5"
                              style="color:var(--neutral-700);background:transparent;border:none;cursor:pointer;">
                              {{ opt.label }}
                            </button>
                          }
                          <div class="h-px mx-3 my-1" style="background:var(--c-border);"></div>
                          <button (click)="removeMember(member)"
                            class="w-full text-left px-3.5 py-2 text-sm font-medium rounded-lg transition-all hover:opacity-80 flex items-center gap-2.5"
                            style="color:var(--c-error);background:transparent;border:none;cursor:pointer;">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                            Eliminar miembro
                          </button>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- TAB 2: Cronograma -->
        <div [style.display]="activeTab() === '2' ? '' : 'none'">
          <app-gantt-chart
            [projectId]="projectId()"
            [sprints]="sprints()"
            [tasks]="tasks()"
            [members]="members()" />
        </div>

        <!-- TAB 1: Sprints + Tablero Kanban -->
        <div [style.display]="activeTab() === '1' ? '' : 'none'">
          <div class="flex flex-col gap-4">
            <div class="flex justify-between items-center flex-wrap gap-2">
              <h2 class="text-lg font-bold m-0" style="color:var(--neutral-700);">Sprints</h2>
              <div class="flex items-center gap-2 flex-wrap">
                <div class="flex rounded-lg border overflow-hidden" style="border-color:var(--surface-card-border);">
                  @for (opt of VIEW_MODE_OPTIONS; track opt.value) {
                    <button (click)="setSprintViewMode(opt.value)"
                      class="px-3 py-1.5 text-xs font-semibold transition-all"
                      [style.background]="sprintViewMode() === opt.value ? 'var(--brand-primary)' : 'transparent'"
                      [style.color]="sprintViewMode() === opt.value ? 'white' : 'var(--neutral-500)'"
                      [style.border]="'none'"
                      style="cursor:pointer;outline:none;">
                      {{ opt.label }}
                    </button>
                  }
                </div>
                @if (canManage() && !hasActiveSprint()) {
                  <button (click)="showCreateSprintDialog.set(true)"
                    class="px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
                    style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
                    <span class="flex items-center gap-1.5">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                      </svg>
                      Nuevo Sprint
                    </span>
                  </button>
                }
              </div>
            </div>

            @if (hasActiveSprint()) {
              <div class="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium" style="background:rgba(255,179,0,0.15);color:var(--brand-warning);">
                <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"/>
                </svg>
                Ya existe un sprint activo. Completa el sprint activo antes de activar otro.
              </div>
            }

            @if (sprints().length === 0 && backlogTasks().length === 0) {
              <app-empty-state
                icon="pi pi-flag"
                title="Sin sprints"
                description="Crea tu primer sprint para comenzar"
                actionLabel="Nuevo Sprint"
                (onAction)="showCreateSprintDialog.set(true)"
              />
            } @else if (sprintViewMode() === 'cards') {
              <div class="flex gap-6 overflow-x-auto pb-4" style="min-height:400px;" cdkDropListGroup>
                <!-- Backlog column -->
                <div class="flex-shrink-0 w-72 flex flex-col rounded-xl border shadow-sm" style="background:var(--surface-card);border-color:var(--surface-card-border);">
                  <div class="flex items-center justify-between px-3 py-2.5 border-b" style="border-color:var(--surface-card-border);">
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-bold" style="color:var(--neutral-700);">Backlog</span>
                      <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:rgba(139,135,153,0.15);color:var(--neutral-500);">{{ backlogTasks().length }}</span>
                    </div>
                    <button (click)="showNewBacklogTask.set(true)"
                      class="text-xs px-2 py-1 rounded-lg font-semibold transition-all hover:opacity-90"
                      style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">+</button>
                  </div>
                  <div cdkDropList id="backlog" [cdkDropListData]="backlogTasks()"
                    (cdkDropListDropped)="onTaskDropped($event)"
                    class="flex flex-col gap-2 p-2 flex-1 overflow-y-auto">
                      @for (task of backlogTasks(); track task.id) {
                        <div cdkDrag [cdkDragData]="task">
                          <div (click)="openTaskDetail(task.id)"
                            class="rounded-lg px-3 py-2.5 text-sm cursor-pointer transition-all hover:shadow-sm" style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);">
                          <div class="font-medium leading-snug mb-1">{{ task.title }}</div>
                          <div class="flex items-center gap-2">
                            <span class="text-xs font-semibold px-1.5 py-0.5 rounded" [style]="priorityStyle(task.priority)">{{ priorityLabel(task.priority) }}</span>
                            @let pct = progressPct(task);
                            @if (pct !== null) {
                              <span class="text-xs font-semibold" [style.color]="pct >= 100 ? 'var(--brand-error)' : 'var(--brand-primary)'">{{ pct }}%</span>
                            }
                            @if (task.dueDate) {
                              <span class="text-xs" style="color:var(--neutral-500);">{{ task.dueDate | date:'d MMM' }}</span>
                            }
                            @if (task.assigneeId) {
                              <span class="text-xs" style="color:var(--neutral-400);">{{ task.assigneeId }}</span>
                            }
                          </div>
                        </div>
                      </div>
                      }
                    @if (backlogTasks().length === 0) {
                      <div class="flex items-center justify-center flex-1 py-8 text-xs" style="color:var(--neutral-400);">Sin tareas</div>
                    }
                  </div>
                </div>

                <!-- Sprint columns -->
                @for (sprint of sprints(); track sprint.id) {
                  @let sprintTasks = sprintTasksMap().get(sprint.id)!;
                  <div class="flex-shrink-0 w-72 flex flex-col rounded-xl border shadow-sm" style="background:var(--surface-card);border-color:var(--surface-card-border);">
                    <div class="flex items-center justify-between px-3 py-2.5 border-b" style="border-color:var(--surface-card-border);">
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="text-sm font-bold truncate" style="color:var(--neutral-700);">{{ sprint.name }}</span>
                        <app-status-badge [status]="sprint.status" />
                      </div>
                      <div class="flex items-center gap-1 flex-shrink-0">
                        <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:rgba(139,135,153,0.15);color:var(--neutral-500);">{{ sprintTasks.length }}</span>
                        @if (canManage() && (sprint.status === 'PLANNING' || sprint.status === 'COMPLETED')) {
                          <button (click)="openDeleteDialog(sprint.id)"
                            class="delete-icon-btn" title="Eliminar sprint">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                          </button>
                        }
                        @if (sprint.status === 'PLANNING' && canManage()) {
                          <button (click)="activateSprint(sprint.id)"
                            class="text-xs px-2 py-1 rounded-lg font-semibold transition-all hover:opacity-90"
                            style="background:var(--brand-success);color:white;border:none;cursor:pointer;">Activar</button>
                        }
                        @if (sprint.status === 'ACTIVE' && canManage()) {
                          <button (click)="openCompleteDialog(sprint.id)"
                            class="text-xs px-2 py-1 rounded-lg font-semibold transition-all hover:opacity-90"
                            style="background:var(--brand-warning);color:white;border:none;cursor:pointer;">Completar</button>
                        }
                      </div>
                    </div>
                    <div cdkDropList [id]="sprint.id" [cdkDropListData]="sprintTasks"
                      (cdkDropListDropped)="onTaskDropped($event)"
                      class="flex flex-col gap-2 p-2 flex-1 overflow-y-auto">
                      @for (task of sprintTasks; track task.id) {
                          <div cdkDrag [cdkDragData]="task">
                            <div (click)="openTaskDetail(task.id)"
                              class="rounded-lg px-3 py-2.5 text-sm cursor-pointer transition-all hover:shadow-sm" style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);">
                              <div class="font-medium leading-snug mb-1">{{ task.title }}</div>
                              <div class="flex items-center gap-2">
                                <span class="text-xs font-semibold px-1.5 py-0.5 rounded" [style]="priorityStyle(task.priority)">{{ priorityLabel(task.priority) }}</span>
                                @let pct = progressPct(task);
                                @if (pct !== null) {
                                  <span class="text-xs font-semibold" [style.color]="pct >= 100 ? 'var(--brand-error)' : 'var(--brand-primary)'">{{ pct }}%</span>
                                }
                                @if (task.dueDate) {
                                  <span class="text-xs" style="color:var(--neutral-500);">{{ task.dueDate | date:'d MMM' }}</span>
                                }
                                @if (task.assigneeId) {
                                  <span class="text-xs" style="color:var(--neutral-400);">{{ task.assigneeId }}</span>
                                }
                              </div>
                            </div>
                          </div>
                        }
                        @if (sprintTasks.length === 0) {
                        <div class="flex items-center justify-center flex-1 py-8 text-xs" style="color:var(--neutral-400);">Sin tareas</div>
                      }
                    </div>
                  </div>
                }
              </div>
            } @else {
              <!-- Listado view -->
              <div class="flex flex-col gap-4">
                @for (sprint of sprints(); track sprint.id) {
                  @let sprintTasks = sprintTasksMap().get(sprint.id)!;
                  <div class="rounded-xl border overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
                    <div class="flex items-center justify-between px-4 py-3 border-b" style="background:var(--surface-card-border);border-color:var(--surface-card-border);">
                      <div class="flex items-center gap-2">
                        <strong class="text-sm" style="color:var(--neutral-700);">{{ sprint.name }}</strong>
                        <app-status-badge [status]="sprint.status" />
                        <span class="text-xs" style="color:var(--neutral-500);">{{ sprint.startDate | slice:0:10 }} — {{ sprint.endDate | slice:0:10 }}</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:rgba(139,135,153,0.15);color:var(--neutral-500);">{{ sprintTasks.length }} tareas</span>
                        @if (canManage() && (sprint.status === 'PLANNING' || sprint.status === 'COMPLETED')) {
                          <button (click)="openDeleteDialog(sprint.id)"
                            class="delete-icon-btn" title="Eliminar sprint">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                          </button>
                        }
                        @if (sprint.status === 'PLANNING' && canManage()) {
                          <button (click)="activateSprint(sprint.id)"
                            class="text-xs px-2 py-1 rounded-lg font-semibold transition-all hover:opacity-90"
                            style="background:var(--brand-success);color:white;border:none;cursor:pointer;">Activar</button>
                        }
                        @if (sprint.status === 'ACTIVE' && canManage()) {
                          <button (click)="openCompleteDialog(sprint.id)"
                            class="text-xs px-2 py-1 rounded-lg font-semibold transition-all hover:opacity-90"
                            style="background:var(--brand-warning);color:white;border:none;cursor:pointer;">Completar</button>
                        }
                      </div>
                    </div>
                    @if (sprintTasks.length > 0) {
                      <div class="divide-y" style="border-color:var(--surface-card-border);">
                        @for (task of sprintTasks; track task.id) {
                          <div (click)="openTaskDetail(task.id)"
                            class="flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-all hover:opacity-80" style="cursor:pointer;">
                            <span class="text-xs font-semibold px-1.5 py-0.5 rounded flex-shrink-0" [style]="priorityStyle(task.priority)">{{ priorityLabel(task.priority) }}</span>
                            <span class="text-sm flex-1 min-w-0 truncate" style="color:var(--neutral-700);">{{ task.title }}</span>
                            @for (label of task.labels; track label) {
                              <span class="text-xs font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0" [style.background]="labelStyle(label).background" [style.color]="labelStyle(label).color">{{ labelName(label) }}</span>
                            }
                            @if (task.assigneeId) {
                              <span class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style="background:var(--brand-primary-light);color:var(--brand-primary);" [pTooltip]="getAssigneeName(task.assigneeId)" tooltipPosition="top">{{ getAssigneeName(task.assigneeId)[0] }}</span>
                            }
                          </div>
                        }
                      </div>
                    } @else {
                      <div class="py-6 text-center text-xs" style="color:var(--neutral-400);">Sin tareas en este sprint</div>
                    }
                  </div>
                }
                @if (backlogTasks().length > 0) {
                  <div class="rounded-xl border overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
                    <div class="flex items-center justify-between px-4 py-3 border-b" style="background:var(--surface-card-border);border-color:var(--surface-card-border);">
                      <div class="flex items-center gap-2">
                        <strong class="text-sm" style="color:var(--neutral-700);">Backlog</strong>
                        <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:rgba(139,135,153,0.15);color:var(--neutral-500);">{{ backlogTasks().length }} tareas</span>
                      </div>
                      <button (click)="showNewBacklogTask.set(true)"
                        class="text-xs px-2 py-1 rounded-lg font-semibold transition-all hover:opacity-90"
                        style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">+</button>
                    </div>
                    <div class="divide-y" style="border-color:var(--surface-card-border);">
                      @for (task of backlogTasks(); track task.id) {
                        <div (click)="openTaskDetail(task.id)"
                          class="flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-all hover:opacity-80" style="cursor:pointer;">
                          <span class="text-xs font-semibold px-1.5 py-0.5 rounded flex-shrink-0" [style]="priorityStyle(task.priority)">{{ priorityLabel(task.priority) }}</span>
                          <span class="text-sm flex-1 min-w-0 truncate" style="color:var(--neutral-700);">{{ task.title }}</span>
                          @for (label of task.labels; track label) {
                            <span class="text-xs font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0" [style.background]="labelStyle(label).background" [style.color]="labelStyle(label).color">{{ labelName(label) }}</span>
                          }
                          @if (task.assigneeId) {
                            <span class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style="background:var(--brand-primary-light);color:var(--brand-primary);" [pTooltip]="getAssigneeName(task.assigneeId)" tooltipPosition="top">{{ getAssigneeName(task.assigneeId)[0] }}</span>
                          }
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

      }
    </div>

    @if (isLoading()) {
      <div class="loading-overlay">
        <div class="loading-content">
          <img class="loading-logo" src="assets/tsx_logo_principal.png" alt="TSX" />
          <div class="loading-ring-wrap">
            <svg class="loading-ring-svg" viewBox="0 0 120 120">
              <circle class="ring-track" cx="60" cy="60" r="52" fill="none" stroke-width="6" />
              <circle class="ring-bar" cx="60" cy="60" r="52" fill="none" stroke-width="6"
                stroke-linecap="round" stroke-dasharray="326.73"
                [attr.stroke-dashoffset]="ringOffset()" />
            </svg>
            <div class="loading-pct">{{ loadingProgress() }}%</div>
          </div>
          <p class="loading-text">Cargando proyecto…</p>
        </div>
      </div>
    }

    <app-invite-member-dialog
      [visible]="showInviteDialog()"
      [projectId]="projectId()"
      [projectName]="project()?.name ?? ''"
      [existingMemberIds]="existingMemberIds()"
      (onCancel)="showInviteDialog.set(false)"
      (memberInvited)="onMemberInvited($event)"
    />
    <app-create-sprint-dialog
      [visible]="showCreateSprintDialog()"
      [projectId]="projectId()"
      [existingSprints]="sprints()"
      (onCancel)="showCreateSprintDialog.set(false)"
      (sprintCreated)="onSprintCreated($event)"
    />
    <app-create-task-dialog
      [visible]="showNewBacklogTask()"
      [initialValues]="{ projectId: projectId() }"
      (onCancel)="showNewBacklogTask.set(false)"
      (taskCreated)="onBacklogTaskCreated($event)"
    />
    @if (sprintToComplete(); as s) {
      <app-complete-sprint-dialog
        [visible]="showCompleteDialog()"
        [sprint]="s"
        [allSprints]="sprints()"
        [projectId]="projectId()"
        (onCancel)="showCompleteDialog.set(false)"
        (sprintCompleted)="onSprintCompleted($event)"
      />
    }
    @if (sprintToDelete(); as s) {
      <app-delete-sprint-dialog
        [visible]="showDeleteSprintDialog()"
        [sprint]="s"
        [tasks]="tasks()"
        [allSprints]="sprints()"
        [projectId]="projectId()"
        (onCancel)="showDeleteSprintDialog.set(false)"
        (sprintDeleted)="onSprintDeleted($event)"
      />
    }
    <app-task-detail-dialog
      [visible]="showTaskDetail()"
      [taskId]="selectedTaskId()"
      (onCancel)="showTaskDetail.set(false); selectedTaskId.set('')"
      (onTaskUpdated)="onTaskUpdated($event)"
      (onDeleteTask)="onTaskDeleted($event)"
    />
  `,
})
export class ProjectDetailComponent {
  readonly projectId = input.required<string>();
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly project = signal<Project | null>(null);
  readonly sprints = signal<Sprint[]>([]);
  readonly members = signal<ProjectMember[]>([]);
  readonly tasks = signal<ProjectTask[]>([]);
  readonly activeTab = signal('1');
  readonly isLoading = signal(true);
  readonly loadingProgress = signal(0);
  readonly ringOffset = computed(() => {
    const r = 52;
    const circ = 2 * Math.PI * r;
    return circ * (1 - this.loadingProgress() / 100);
  });
  readonly loadError = signal('');

  readonly showInviteDialog = signal(false);
  readonly showCreateSprintDialog = signal(false);
  readonly showCompleteDialog = signal(false);
  readonly showNewBacklogTask = signal(false);
  readonly showTaskDetail = signal(false);
  readonly selectedTaskId = signal('');
  readonly showProjectMenu = signal(false);

  readonly editingMember = signal<ProjectMember | null>(null);
  readonly editingRole = signal<ProjectRole>('DEVELOPER');
  readonly sprintToComplete = signal<Sprint | null>(null);
  readonly sprintToDelete = signal<Sprint | null>(null);
  readonly showDeleteSprintDialog = signal(false);
  readonly showMemberMenu = signal(false);
  readonly sprintViewMode = signal<'cards' | 'list'>('cards');
  setSprintViewMode(value: string) {
    if (value === 'cards' || value === 'list') {
      this.sprintViewMode.set(value);
    }
  }
  readonly labelStyle = labelStyle;
  readonly labelName = labelName;

  readonly VIEW_MODE_OPTIONS = [
    { label: 'Tarjetas', value: 'cards' },
    { label: 'Listado', value: 'list' },
  ];

  readonly ROLE_OPTIONS: { label: string; value: ProjectRole }[] = [
    { label: 'Project Manager', value: 'PM' },
    { label: 'Product Owner', value: 'PO' },
    { label: 'Developer', value: 'DEVELOPER' },
    { label: 'Viewer', value: 'VIEWER' },
  ];

  readonly tabs = computed(() => {
    const base = [
      { label: 'Sprints', value: '1' },
      { label: 'Cronograma', value: '2' },
      { label: 'Miembros', value: '3' },
    ];
    return base;
  });

  readonly activeSprint = computed(() =>
    this.sprints().find(s => s.status === 'ACTIVE') ?? null,
  );

  readonly userProjectRole = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return null;
    return this.members().find(m => m.userId === user.userId)?.projectRole ?? null;
  });

  readonly canManage = computed(() =>
    permissions.canManageSprints(this.authService.globalRole()!, this.userProjectRole()),
  );

  readonly canDeleteProject = computed(() => {
    const project = this.project();
    const user = this.authService.currentUser();
    if (!project || !user) return false;
    return permissions.canDeleteProject(
      user.globalRole,
      this.userProjectRole(),
      project.ownerId,
      user.userId,
    );
  });

  readonly canManageMembers = computed(() =>
    permissions.canManageMembers(this.authService.globalRole()!, this.userProjectRole()),
  );

  readonly ownerName = computed(() => {
    const p = this.project();
    if (!p) return '—';
    const user = MOCK_USERS_LIST.find(u => u.userId === p.ownerId);
    return user?.fullName ?? p.ownerId;
  });

  readonly projectTasks = computed(() =>
    this.tasks(),
  );

  readonly sprintTasksMap = computed(() => {
    const map = new Map<string, ProjectTask[]>();
    const all = this.tasks();
    for (const s of this.sprints()) {
      map.set(s.id, all.filter(t => t.sprintId === s.id));
    }
    return map;
  });

  readonly totalTasks = computed(() => this.projectTasks().length);
  readonly doneTasks = computed(() =>
    this.projectTasks().filter(t => t.status === 'DONE').length,
  );
  readonly inProgressTasks = computed(() =>
    this.projectTasks().filter(t => t.status === 'IN_PROGRESS').length,
  );
  readonly overdueTasks = computed(() =>
    this.projectTasks().filter(t =>
      !!t.dueDate && new Date(t.dueDate) < new Date() &&
      t.status !== 'DONE' && t.status !== 'CANCELLED',
    ).length,
  );

  readonly backlogTasks = computed(() =>
    this.projectTasks().filter(t => !t.sprintId),
  );

  readonly existingMemberIds = computed(() =>
    this.members().map(m => m.userId),
  );

  readonly hasActiveSprint = computed(() =>
    this.sprints().some(s => s.status === 'ACTIVE'),
  );

  readonly plannedSprintOptions = computed(() =>
    this.sprints()
      .filter(s => s.status === 'PLANNING')
      .map(s => ({ label: s.name, value: s.id })),
  );

  memberName(m: ProjectMember): string {
    return m.userName ?? m.userId;
  }

  memberEmail(m: ProjectMember): string {
    return m.userEmail ?? '';
  }

  getAssigneeName(userId: string): string {
    return this.members().find(m => m.userId === userId)?.userName ?? userId;
  }

  constructor() {
    effect((onCleanup) => {
      const id = this.projectId();
      if (!id) return;
      const timer = setTimeout(() => this.loadData(id));
      onCleanup(() => clearTimeout(timer));
    });
  }

  private loadData(id: string): void {
    this.isLoading.set(true);
    this.loadingProgress.set(0);
    this.loadError.set('');

    const results: {
      project?: Project | null;
      sprints?: Sprint[];
      members?: ProjectMember[];
      tasks?: ProjectTask[];
    } = {};
    let completed = 0;

    const withFallback = <T>(obs: Observable<T>, fallback: T, label: string) =>
      obs.pipe(catchError(e => { console.error(`${label} failed:`, e); return of(fallback); }));

    const checkDone = () => {
      completed++;
      this.loadingProgress.set(Math.round((completed / 4) * 100));
      if (completed === 4) {
        if (!results.project) {
          this.isLoading.set(false);
          this.loadError.set('No se pudo cargar el proyecto. Verifica que exista en el servidor.');
          return;
        }
        this.project.set(results.project);
        this.sprints.set(results.sprints ?? []);
        this.members.set(results.members ?? []);
        this.tasks.set(results.tasks ?? []);
        // 1st pass: render all tab data behind the overlay (tabs already in DOM)
        this.cdr.detectChanges();
        setTimeout(() => {
          this.isLoading.set(false);
          // 2nd pass: overlay removed, content ready
          this.cdr.detectChanges();
          // 3rd pass: settle CDK drag-drop + child component bindings
          setTimeout(() => this.cdr.detectChanges(), 50);
        }, 50);
      }
    };

    withFallback(this.api.getProjectById(id), null as any, 'Project')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(p => { results.project = p; checkDone(); });

    withFallback(this.api.getSprintsByProject(id), [], 'Sprints')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(s => { results.sprints = s; checkDone(); });

    withFallback(this.api.getProjectMembers(id), [], 'Members')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(m => { results.members = m; checkDone(); });

    withFallback(this.api.getTasksByProject(id), [], 'Tasks')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(t => { results.tasks = t; checkDone(); });
  }

  toggleProjectMenu(): void {
    this.showProjectMenu.update(v => !v);
  }

  toggleMemberMenu(member: ProjectMember): void {
    if (this.editingMember()?.userId === member.userId && this.showMemberMenu()) {
      this.showMemberMenu.set(false);
      this.editingMember.set(null);
    } else {
      this.editingMember.set(member);
      this.editingRole.set(member.projectRole);
      this.showMemberMenu.set(true);
    }
  }

  changeMemberRole(member: ProjectMember, newRole: ProjectRole): void {
    member.projectRole = newRole;
    this.showMemberMenu.set(false);
  }

  removeMember(member: ProjectMember): void {
    this.api.removeProjectMember(member.projectId, member.userId).subscribe({
      next: () => {
        this.members.update(m => m.filter(x => x.userId !== member.userId));
        this.showMemberMenu.set(false);
      },
      error: (err) => {
        console.error('Failed to remove member:', err);
      },
    });
  }

  onMemberInvited(member: ProjectMember): void {
    this.members.update(m => [...m, member]);
  }

  priorityStyle(p: string): Record<string, string> {
    const map: Record<string, Record<string, string>> = {
      CRITICAL: { background: 'rgba(220,38,38,0.15)', color: '#dc2626' },
      HIGH: { background: 'rgba(239,68,68,0.12)', color: '#ef4444' },
      MEDIUM: { background: 'rgba(234,179,8,0.15)', color: '#ca8a04' },
      LOW: { background: 'rgba(107,114,128,0.12)', color: '#6b7280' },
    };
    return map[p] ?? { background: 'rgba(107,114,128,0.12)', color: '#6b7280' };
  }

  priorityLabel(p: string): string {
    const map: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', CRITICAL: 'Crítica' };
    return map[p] ?? p;
  }

  progressPct(task: ProjectTask): number | null {
    if (task.estimationType !== 'ESTIMATED_HOURS' || !task.estimatedHours || task.estimatedHours <= 0 || !task.totalTimeSpentMinutes) return null;
    return Math.min(100, Math.round((task.totalTimeSpentMinutes / (task.estimatedHours * 60)) * 100));
  }

  onTaskDropped(event: CdkDragDrop<ProjectTask[]>): void {
    if (event.previousContainer === event.container) return;
    const task: ProjectTask = event.item.data;
    if (!task?.id) return;
    const targetSprintId = event.container.id === 'backlog' ? null : event.container.id;
    const fromSprintId = task.sprintId;

    this.tasks.update(list =>
      list.map(t => t.id === task.id ? { ...t, sprintId: targetSprintId } : t)
    );

    const request = targetSprintId
      ? this.api.moveTaskToSprint(task.id, targetSprintId)
      : this.api.removeFromSprint(task.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      error: (err) => {
        this.tasks.update(list =>
          list.map(t => t.id === task.id ? { ...t, sprintId: fromSprintId } : t)
        );
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'No se pudo mover la tarea',
        });
      },
    });
  }

  activateSprint(sprintId: string): void {
    this.api.activateSprint(this.projectId(), sprintId).subscribe({
      next: (s) => {
        this.sprints.update(list => list.map(sp => sp.id === s.id ? s : sp));
      },
    });
  }

  openCompleteDialog(sprintId: string): void {
    const sprint = this.sprints().find(s => s.id === sprintId);
    if (sprint) {
      this.sprintToComplete.set(sprint);
      this.showCompleteDialog.set(true);
    }
  }

  openDeleteDialog(sprintId: string): void {
    const sprint = this.sprints().find(s => s.id === sprintId);
    if (sprint) {
      this.sprintToDelete.set(sprint);
      this.showDeleteSprintDialog.set(true);
    }
  }

  onSprintDeleted(sprintId: string): void {
    this.sprints.update(list => list.filter(s => s.id !== sprintId));
    this.showDeleteSprintDialog.set(false);
    this.sprintToDelete.set(null);
    this.reloadTasks();
  }

  onSprintCreated(sprint: Sprint): void {
    this.sprints.update(list => [...list, sprint]);
    this.showCreateSprintDialog.set(false);
    this.messageService.add({
      severity: 'success',
      summary: 'Sprint creado',
      detail: `${sprint.name} creado exitosamente`,
    });
  }

  openTaskDetail(taskId: string): void {
    this.selectedTaskId.set(taskId);
    this.showTaskDetail.set(true);
  }

  onTaskUpdated(updated: ProjectTask): void {
    this.tasks.update(list => list.map(t => t.id === updated.id ? updated : t));
  }

  onTaskDeleted(taskId: string): void {
    this.tasks.update(list => list.filter(t => t.id !== taskId));
    this.showTaskDetail.set(false);
    this.selectedTaskId.set('');
    this.messageService.add({
      severity: 'success',
      summary: 'Tarea eliminada',
      detail: 'La tarea ha sido eliminada correctamente',
    });
  }

  reloadTasks(): void {
    this.api.getTasksByProject(this.projectId()).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(tasks => {
      this.tasks.set(tasks);
    });
  }

  onBacklogTaskCreated(task: ProjectTask): void {
    this.tasks.update(list => [...list, task]);
    this.showNewBacklogTask.set(false);
    this.messageService.add({
      severity: 'success',
      summary: 'Tarea creada exitosamente',
      detail: `"${task.title}" ha sido agregada al backlog`,
    });
  }

  deleteProject(): void {
    const project = this.project();
    if (!project) return;
    const confirmed = window.confirm(`¿Estás seguro de eliminar "${project.name}"? Esta acción no se puede deshacer.`);
    if (!confirmed) return;
    this.api.deleteProject(project.id).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Proyecto eliminado',
          detail: `${project.name} ha sido eliminado`,
        });
        this.router.navigate(['/admin/scrum/projects']);
      },
      error: (err) => {
        console.error('Failed to delete project:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'No se pudo eliminar el proyecto',
        });
      },
    });
  }

  onSprintCompleted(sprint: Sprint): void {
    this.sprints.update(list => list.map(s => s.id === sprint.id ? sprint : s));
    this.showCompleteDialog.set(false);
    this.sprintToComplete.set(null);
  }

  moveToSprint(task: ProjectTask, sprintId: string): void {
    const sprintName = this.sprints().find(s => s.id === sprintId)?.name ?? 'sprint';
    this.api.moveTaskToSprint(task.id, sprintId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => {
        this.tasks.update(list => list.map(t => t.id === updated.id ? updated : t));
        this.messageService.add({
          severity: 'success',
          summary: 'Tarea asignada',
          detail: `${task.title} movida a ${sprintName}`,
        });
      },
      error: (err) => {
        console.error('Failed to move task to sprint:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'No se pudo mover la tarea al sprint',
        });
      },
    });
  }
}
