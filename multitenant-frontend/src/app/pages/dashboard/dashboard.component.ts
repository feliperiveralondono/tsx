import { Component, OnInit, inject, signal, computed, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { MOCK_TASKS, MOCK_MEMBERS, MOCK_PROJECTS, MOCK_SPRINTS, MOCK_TENANT, filterByTenant } from '../../core/mocks/mock-data';
import { MetricCardComponent } from '../../shared/components/metric-card/metric-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { RecentActivityComponent, type ActivityItem } from '../../shared/components/recent-activity/recent-activity.component';
import type { ProjectTask } from '../../core/types/domain.types';

@Component({
  selector: 'app-admin-metrics',
  standalone: true,
  imports: [CommonModule, MetricCardComponent, StatusBadgeComponent, RecentActivityComponent, RouterModule],
  template: `
    <div class="grid gap-4 mb-8" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));">
      <app-metric-card title="Proyectos" [value]="totalProjects().toString()" icon="pi-folder" />
      <app-metric-card title="Sprints Activos" [value]="activeSprints().toString()" icon="pi-flag" />
      <app-metric-card title="Tareas Abiertas" [value]="openTasks().toString()" icon="pi-check-square" />
      <app-metric-card title="Miembros" [value]="totalMembers().toString()" icon="pi-users" />
    </div>

    <h3 class="text-base font-bold m-0 mb-3" style="color:var(--neutral-700);">Proyectos Recientes</h3>
    <div class="rounded-xl border overflow-hidden mb-6" style="background:var(--surface-card);border-color:var(--surface-card-border);">
      <table class="w-full text-sm">
        <thead>
          <tr style="background:var(--surface-card-border);">
            <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Nombre</th>
            <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Estado</th>
            <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Avance</th>
          </tr>
        </thead>
        <tbody>
          @for (proj of recentProjects(); track proj.name) {
            <tr class="border-t" style="border-color:var(--surface-card-border);">
              <td class="px-4 py-3 font-medium" style="color:var(--neutral-700);">{{ proj.name }}</td>
              <td class="px-4 py-3"><app-status-badge [status]="proj.status" /></td>
              <td class="px-4 py-3" style="color:var(--neutral-500);">{{ proj.dueDate || '—' }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    <h3 class="text-base font-bold m-0 mb-3" style="color:var(--neutral-700);">Actividad Reciente</h3>
    <app-recent-activity [activities]="recentActivities()" />

    <button routerLink="/admin/scrum/projects/new"
      class="mt-4 px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
      style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
      Nuevo Proyecto
    </button>
  `,
})
class AdminMetricsComponent {
  private dash = inject(forwardRef(() => DashboardComponent));
  readonly totalProjects = this.dash.totalProjects;
  readonly activeSprints = this.dash.activeSprints;
  readonly openTasks = this.dash.openTasks;
  readonly totalMembers = this.dash.totalMembers;
  readonly recentProjects = this.dash.recentProjects;
  readonly recentActivities = this.dash.recentActivities;
}

@Component({
  selector: 'app-pm-dashboard',
  standalone: true,
  imports: [CommonModule, MetricCardComponent, RouterModule, PriorityBadgeComponent, StatusBadgeComponent],
  template: `
    <div class="grid gap-4 mb-8" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));">
      <app-metric-card title="Mis Proyectos" value="2" icon="pi-folder" />
      <app-metric-card title="Sprint Actual" value="Sprint 1" icon="pi-flag" />
      <app-metric-card title="Tareas Equipo" [value]="teamTasks().toString()" icon="pi-check-square" />
      <app-metric-card title="Vencidas" [value]="overdueTasks().toString()" icon="pi-exclamation-triangle" trend="down" />
    </div>

    <h3 class="text-base font-bold m-0 mb-3" style="color:var(--neutral-700);">Burndown</h3>
    <div class="rounded-xl p-5 border mb-6" style="background:var(--surface-card);border-color:var(--surface-card-border);">
      <div style="position:relative;height:200px;">
        <svg width="100%" height="200" viewBox="0 0 600 180" style="overflow:visible;">
          <line x1="0" y1="160" x2="580" y2="160" stroke="var(--surface-card-border)" stroke-width="1"/>
          <line x1="0" y1="10" x2="0" y2="160" stroke="var(--surface-card-border)" stroke-width="1"/>
          <polyline points="0,10 100,30 200,50 300,70 400,90 500,110 580,130" fill="none" stroke="var(--brand-primary)" stroke-width="2" stroke-dasharray="6,4"/>
          <polyline points="0,10 100,25 200,55 300,60 580,130" fill="none" stroke="var(--brand-warning)" stroke-width="2"/>
          <circle cx="0" cy="10" r="3" fill="var(--brand-primary)"/>
          <circle cx="580" cy="130" r="3" fill="var(--brand-primary)"/>
          <circle cx="0" cy="10" r="3" fill="var(--brand-warning)"/>
          <circle cx="300" cy="60" r="3" fill="var(--brand-warning)"/>
          <text x="10" y="20" font-size="10" fill="var(--neutral-400)">21</text>
          <text x="575" y="145" font-size="10" fill="var(--neutral-400)">Día 7</text>
          <text x="30" y="175" font-size="10" fill="var(--brand-primary)">Ideal</text>
          <text x="100" y="175" font-size="10" fill="var(--brand-warning)">Real</text>
        </svg>
      </div>
    </div>

    <h3 class="text-base font-bold m-0 mb-3" style="color:var(--neutral-700);">Tareas Bloqueadas</h3>
    <div class="flex flex-col gap-1">
      @for (task of blockedTasks(); track task.id) {
        <div class="flex items-center justify-between text-sm py-2">
          <span style="color:var(--neutral-700);">{{ task.title }}</span>
          <app-priority-badge [priority]="task.priority" />
        </div>
      }
      @if (blockedTasks().length === 0) {
        <p style="color:var(--neutral-500);font-size:0.875rem;">Sin tareas bloqueadas</p>
      }
    </div>

    <button routerLink="/admin/scrum/projects/proj-001"
      class="mt-4 px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
      style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
      Ver Tablero
    </button>
  `,
})
class PmDashboardComponent {
  private dash = inject(forwardRef(() => DashboardComponent));
  private auth = inject(AuthService);
  private currentTenantId = computed(() => this.auth.currentUser()?.tenantId);
  readonly teamTasks = computed(() => filterByTenant(MOCK_TASKS, this.currentTenantId()).length);
  readonly overdueTasks = this.dash.overdueTasks;
  readonly blockedTasks = this.dash.blockedTasks;
}

@Component({
  selector: 'app-developer-dashboard',
  standalone: true,
  imports: [CommonModule, MetricCardComponent, RouterModule, PriorityBadgeComponent, StatusBadgeComponent],
  template: `
    <div class="grid gap-4 mb-8" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));">
      <app-metric-card title="Hoy" [value]="todayTasks().toString()" icon="pi-calendar" />
      <app-metric-card title="En Progreso" [value]="inProgressCount().toString()" icon="pi-spinner" />
      <app-metric-card title="En QA" [value]="qaCount().toString()" icon="pi-check-circle" />
      <app-metric-card title="Esta Semana" [value]="thisWeek().toString()" icon="pi-chart-bar" />
    </div>

    <h3 class="text-base font-bold m-0 mb-3" style="color:var(--neutral-700);">Mis Tareas</h3>
    <div class="flex flex-col gap-1">
      @for (task of sortedTasks(); track task.id) {
        <div class="flex items-center justify-between text-sm py-2">
          <div>
            <span style="color:var(--neutral-700);">{{ task.title }}</span>
            @if (isOverdue(task)) {
              <span class="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full" style="background:var(--brand-error-light);color:var(--brand-error);">Vencida</span>
            }
          </div>
          <app-priority-badge [priority]="task.priority" />
        </div>
      }
    </div>

    <button routerLink="/tasks"
      class="mt-4 px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
      style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
      Ver Mis Tareas
    </button>
  `,
})
class DeveloperDashboardComponent {
  private auth = inject(AuthService);
  private dash = inject(forwardRef(() => DashboardComponent));
  private myTasks = this.dash.myTasks;

  readonly todayTasks = computed(() =>
    this.myTasks().filter((t: ProjectTask) => t.status === 'IN_PROGRESS' || t.status === 'QA'),
  );
  readonly inProgressCount = computed(() =>
    this.myTasks().filter((t: ProjectTask) => t.status === 'IN_PROGRESS').length,
  );
  readonly qaCount = computed(() =>
    this.myTasks().filter((t: ProjectTask) => t.status === 'QA').length,
  );
  readonly thisWeek = computed(() => this.myTasks().length);
  readonly sortedTasks = computed(() =>
    [...this.myTasks()].sort((a: ProjectTask, b: ProjectTask) => {
      const order: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
      return (order[a.priority] ?? 99) - (order[b.priority] ?? 99);
    }),
  );
  readonly isOverdue = (task: ProjectTask) =>
    !!task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE' && task.status !== 'CANCELLED';
}

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="rounded-xl p-6 border" style="background:var(--surface-card);border-color:var(--surface-card-border);">
      <h3 class="text-base font-bold m-0 mb-2" style="color:var(--neutral-700);">Bienvenido</h3>
      <p class="text-sm m-0 mb-4" style="color:var(--neutral-500);">{{ MOCK_TENANT.name }}</p>
      <button routerLink="/tasks"
        class="mt-4 px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
        style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
        Mis Solicitudes
      </button>
    </div>
  `,
})
class UserDashboardComponent {
  readonly MOCK_TENANT = MOCK_TENANT;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterModule,
    MetricCardComponent, StatusBadgeComponent, PriorityBadgeComponent,
    RecentActivityComponent, AdminMetricsComponent, PmDashboardComponent,
    DeveloperDashboardComponent, UserDashboardComponent,
  ],
  template: `
    <div class="p-6">
      <div class="mb-6">
        <h1 class="text-2xl font-bold m-0" style="color:var(--neutral-700);">Dashboard</h1>
      </div>

      @switch (authService.globalRole()) {
        @case ('SUPER_ADMIN') { <app-admin-metrics /> }
        @case ('ADMIN_EMPRESA') { <app-admin-metrics /> }
        @case ('PM') { <app-pm-dashboard /> }
        @case ('AGENTE') {
          @if (isPmOrPo()) { <app-pm-dashboard /> }
          @else { <app-developer-dashboard /> }
        }
        @default { <app-user-dashboard /> }
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly api = inject(ApiService);

  readonly isPmOrPo = computed(() => {
    const projectRole = this.authService.getProjectRole('proj-001');
    return projectRole === 'PM' || projectRole === 'PO';
  });

  readonly currentTenantId = computed(() => this.authService.currentUser()?.tenantId);

  readonly totalProjects = computed(() => filterByTenant(MOCK_PROJECTS, this.currentTenantId()).length);
  readonly activeSprints = computed(() => filterByTenant(MOCK_SPRINTS, this.currentTenantId()).filter(s => s.status === 'ACTIVE').length);
  readonly openTasks = computed(() => filterByTenant(MOCK_TASKS, this.currentTenantId()).filter(t => t.status !== 'DONE' && t.status !== 'CANCELLED').length);
  readonly totalMembers = computed(() => {
    const tenantMembers = filterByTenant(MOCK_MEMBERS, this.currentTenantId());
    const ids = new Set(tenantMembers.map(m => m.userId));
    return ids.size;
  });

  readonly recentProjects = computed(() => [...filterByTenant(MOCK_PROJECTS, this.currentTenantId())].slice(-5).reverse());
  readonly recentActivities = signal<ActivityItem[]>([]);
  readonly myTasks = computed(() =>
    filterByTenant(MOCK_TASKS, this.currentTenantId()).filter(t => t.assigneeId === this.authService.currentUser()?.userId),
  );

  readonly blockedTasks = computed(() =>
    filterByTenant(MOCK_TASKS, this.currentTenantId()).filter(t => t.status === 'IN_PROGRESS' && t.assigneeId === this.authService.currentUser()?.userId),
  );

  ngOnInit(): void {
    this.recentActivities.set([
      { id: 'a1', user: 'Pedro Manager', action: 'creó el proyecto', target: 'Portal Cliente', timestamp: new Date().toISOString() },
      { id: 'a2', user: 'Diego Navarro', action: 'movió la tarea', target: 'Login con JWT', timestamp: new Date(Date.now() - 3600000).toISOString() },
      { id: 'a3', user: 'Sofía Torres', action: 'asignó', target: 'Dashboard principal', timestamp: new Date(Date.now() - 7200000).toISOString() },
    ]);
  }

  readonly overdueTasks = computed(() =>
    this.myTasks().filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'DONE' && t.status !== 'CANCELLED'),
  );
}
