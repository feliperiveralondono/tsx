import { Component, input, output, computed } from '@angular/core';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { ChipModule } from 'primeng/chip';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import type { Sprint, ProjectRole } from '../../../core/types/domain.types';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import type { ProjectTask } from '../../../core/types/domain.types';

@Component({
  selector: 'app-sprint-card',
  standalone: true,
  imports: [CardModule, ButtonModule, ChipModule, ProgressBarModule, TagModule, StatusBadgeComponent, DatePipe, RouterLink],
  template: `
    <p-card>
      <div class="sprint-card">
        <div class="card-header">
          <span class="sprint-name">{{ sprint().name }}</span>
          <app-status-badge [status]="sprint().status" />
          @let days = daysRemaining();
          @if (days != null && sprint().status === 'ACTIVE') {
            <p-tag [value]="days + ' días'" [severity]="days <= 3 ? 'danger' : 'warn'" />
          }
          @if (canManage() && (sprint().status === 'PLANNING' || sprint().status === 'COMPLETED')) {
            <button (click)="onDelete.emit(sprint().id)" class="delete-btn" title="Eliminar sprint">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
            </button>
          }
        </div>

        @if (sprint().goal) {
          <p class="sprint-goal">{{ sprint().goal }}</p>
        }

        <p class="sprint-dates">
          {{ sprint().startDate | date:'d MMM' :'' :'es' }}
          →
          {{ sprint().endDate | date:'d MMM yyyy' :'' :'es' }}
        </p>

        <p-progressBar [value]="progressPct()" />

        <div class="card-footer">
          @if (sprint().status === 'COMPLETED' && sprint().velocity) {
            <p-chip [label]="'🏃 ' + sprint().velocity + ' SP'" />
          }

          @if (sprint().status === 'PLANNING') {
            @if (canManage()) {
              <button pButton label="Activar" size="small" severity="success" (click)="onActivate.emit(sprint().id)"></button>
            }
          } @else if (sprint().status === 'ACTIVE') {
            <button pButton label="Ver Tablero" size="small" [routerLink]="['/admin/scrum/projects', sprint().projectId, 'board']"></button>
            @if (canManage()) {
              <button pButton label="Completar" size="small" severity="warn" (click)="onComplete.emit(sprint().id)"></button>
            }
          } @else if (sprint().status === 'COMPLETED') {
            <button pButton label="Ver Resumen" size="small" severity="secondary" (click)="onViewBoard.emit(sprint().id)"></button>
          }
        </div>
      </div>
    </p-card>
  `,
  styles: [`
    .sprint-card { display: flex; flex-direction: column; gap: 0.5rem; }
    .card-header { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .sprint-name { font-size: 1rem; font-weight: 600; color: #1a1a2e; }
    .sprint-goal { font-size: 0.8125rem; color: #8B8799; font-style: italic; margin: 0; }
    .sprint-dates { font-size: 0.8125rem; color: #565557; margin: 0; }
    .card-footer { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .delete-btn {
      margin-left: auto;
      background: none; border: none; cursor: pointer;
      padding: 0.25rem;
      border-radius: 6px;
      color: var(--c-muted, #8b8fa3);
      transition: color 0.15s, background 0.15s;
      display: flex; align-items: center; justify-content: center;
    }
    .delete-btn:hover { color: var(--c-error, #dc2626); background: rgba(220,38,38,0.1); }
  `]
})
export class SprintCardComponent {
  readonly sprint = input.required<Sprint>();
  readonly userRole = input<ProjectRole | null>(null);
  readonly tasks = input<ProjectTask[]>([]);
  readonly onActivate = output<string>();
  readonly onComplete = output<string>();
  readonly onViewBoard = output<string>();
  readonly onDelete = output<string>();

  readonly canManage = computed(() => {
    const role = this.userRole();
    return role === 'PM';
  });

  readonly daysRemaining = computed(() => {
    const s = this.sprint();
    if (s.status !== 'ACTIVE' || !s.endDate) return null;
    const end = new Date(s.endDate);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  });

  readonly progressPct = computed(() => {
    const tasks = this.tasks();
    if (tasks.length === 0) return 0;
    const done = tasks.filter(t => t.status === 'DONE' || t.status === 'CANCELLED').length;
    return Math.round((done / tasks.length) * 100);
  });
}
