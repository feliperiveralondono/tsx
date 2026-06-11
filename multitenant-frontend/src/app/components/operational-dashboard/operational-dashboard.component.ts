import { Component, OnInit, AfterViewInit, inject, signal, ViewChild, ElementRef, PLATFORM_ID, Inject, computed } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { DashboardService } from '../../services/dashboard.service';
import { AuthService } from '../../services/auth.service';
import { AgentTicketService } from '../../services/agent-ticket.service';
import { ApiService } from '../../core/services/api.service';
import { TenantThemeService } from '../../services/tenant-theme.service';
import { TenantService } from '../../services/tenant.service';
import { SuperAdminService } from '../../services/super-admin.service';
import { PlatformService } from '../../services/platform.service';
import { AnalyticsDTO, AnalyticsFilters } from '../../models/analytics.model';
import { Sprint, ProjectTask, TaskStatus } from '../../core/types/domain.types';
import type { SuperAdminTenant } from '../../models/tenant.model';

interface SprintDashboardData {
  sprintId: string;
  sprintName: string;
  projectName: string;
  statusCounts: Record<TaskStatus, number>;
  totalTasks: number;
  completedTasks: number;
  progressPercent: number;
}

interface OverdueTaskItem {
  title: string;
  projectName: string;
  sprintName: string;
  dueDate: string;
  daysOverdue: number;
  status: TaskStatus;
}

@Component({
  selector: 'app-operational-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen p-6" style="background:var(--neutral-50);">
      <div class="max-w-7xl mx-auto">

        <!-- ── Company Branding ── -->
        @if (companyConfig(); as cfg) {
        <div class="bg-white shadow-sm mb-6 overflow-hidden" style="border-radius:var(--radius-lg);">
          <div class="px-5 py-4 border-b flex items-center justify-between" style="border-color:var(--surface-card-border);">
            <h3 class="text-sm font-bold m-0" style="color:var(--neutral-700);">{{ companyName() }}</h3>
            <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:var(--brand-primary-light);color:var(--brand-primary);">{{ companyPlan() }}</span>
          </div>
          <div class="p-5 flex flex-wrap items-end gap-6">
            <div class="flex flex-col gap-2">
              <span class="text-xs font-semibold" style="color:var(--neutral-500);">Logo</span>
              <div class="w-48 h-32 rounded-lg border flex items-center justify-center overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
                @if (companyLogo(); as url) {
                  <img [src]="url" alt="Logo" class="max-w-full max-h-full object-contain p-2">
                } @else {
                  <span class="text-xs" style="color:var(--neutral-400);">Sin logo</span>
                }
              </div>
              @if (!auth.isAgent()) {
              <label class="px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all hover:opacity-90 inline-flex items-center gap-1.5 self-start" style="background:var(--brand-primary);color:white;border:none;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                Subir logo
                <input type="file" accept="image/png,image/jpeg" class="hidden" (change)="onUploadLogo($event)">
              </label>
              @if (uploadingLogo()) {
                <span class="text-xs" style="color:var(--neutral-400);">Subiendo...</span>
              }
              }
            </div>
            <div class="flex flex-col gap-1.5">
              <span class="text-sm" style="color:var(--neutral-600);">Estado: <strong style="color:var(--neutral-700);">{{ cfg.status }}</strong></span>
              <span class="text-sm" style="color:var(--neutral-600);">Proyectos: <strong style="color:var(--neutral-700);">{{ (myModules()['projects'] ?? false) ? 'Activado' : 'Desactivado' }}</strong></span>
            </div>
          </div>
        </div>
        }

        <!-- ── Metrics ── -->
        @if (auth.isSuperAdmin()) {
        <div class="grid gap-4 mb-6" style="grid-template-columns:repeat(3,1fr);">
          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider m-0 mb-1" style="color:var(--neutral-500);">Tenants Activos</p>
            <span class="text-3xl font-bold" style="color:var(--neutral-700);">{{ tenantsList().length }}</span>
          </div>
          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider m-0 mb-1" style="color:var(--neutral-500);">Proyectos (todos)</p>
            <span class="text-3xl font-bold" style="color:var(--neutral-700);">—</span>
          </div>
          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider m-0 mb-1" style="color:var(--neutral-500);">Servidores</p>
            <span class="text-3xl font-bold" style="color:var(--neutral-700);">{{ tenantsList().length }}</span>
          </div>
        </div>
        } @else {
        <div class="grid gap-4 mb-6" style="grid-template-columns:repeat(3,1fr);">
          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider m-0 mb-1" style="color:var(--neutral-500);">Usuarios</p>
            <span class="text-3xl font-bold" style="color:var(--neutral-700);">—</span>
          </div>
          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider m-0 mb-1" style="color:var(--neutral-500);">Proyectos Activos</p>
            <span class="text-3xl font-bold" style="color:var(--neutral-700);">—</span>
          </div>
          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider m-0 mb-1" style="color:var(--neutral-500);">Tickets Abiertos</p>
            <span class="text-3xl font-bold" style="color:var(--neutral-700);">{{ (service.analytics()?.openTickets ?? '—') }}</span>
          </div>
        </div>
        }

        <!-- ── Tenants Table (super admin only) ── -->
        @if (auth.isSuperAdmin()) {
        <div class="bg-white shadow-sm mb-6 overflow-hidden" style="border-radius:var(--radius-lg);">
          <div class="px-5 py-4 border-b" style="border-color:var(--surface-card-border);">
            <h3 class="text-sm font-bold m-0" style="color:var(--neutral-700);">Empresas</h3>
          </div>
          @if (tenantsLoading()) {
          <div class="text-center py-12">
            <div class="animate-spin rounded-full h-6 w-6 mx-auto" style="border:2px solid var(--neutral-200);border-top-color:var(--brand-primary);"></div>
          </div>
          } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr style="background:var(--neutral-50);">
                  <th class="px-4 py-3 text-left font-semibold cursor-pointer select-none" style="color:var(--neutral-600);" (click)="sortField.set('nombre'); sortOrder.set(sortOrder() === 1 ? -1 : 1)">Empresa</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Estado</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Módulo Proyectos</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (t of sortedTenants(); track t.id) {
                <tr class="border-t" style="border-color:var(--surface-card-border);">
                  <td class="px-4 py-3 font-medium" style="color:var(--neutral-700);">{{ t.nombre ?? t.tenantId }}</td>
                  <td class="px-4 py-3">
                    <span class="text-xs font-semibold px-2 py-0.5 rounded-full" [style.background]="t.status === 'ACTIVE' ? '#d1fae5' : '#fef2f2'" [style.color]="t.status === 'ACTIVE' ? '#059669' : 'var(--brand-error)'">{{ t.status }}</span>
                  </td>
                  <td class="px-4 py-3">
                    <label class="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" class="sr-only peer" [checked]="superModules()[t.tenantId] ?? false" (change)="toggleProjectModule(t, $any($event.target).checked)" />
                      <div class="w-9 h-5 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"
                        [style.background]="(superModules()[t.tenantId] ?? false) ? 'var(--brand-primary)' : 'var(--neutral-300)'">
                      </div>
                    </label>
                  </td>
                  <td class="px-4 py-3">
                    <span class="text-xs" style="color:var(--neutral-400);">{{ t.uptime ?? '—' }}</span>
                  </td>
                </tr>
                } @empty {
                <tr>
                  <td colspan="4" class="px-4 py-12 text-center text-sm" style="color:var(--neutral-400);">No hay empresas registradas</td>
                </tr>
                }
              </tbody>
            </table>
          </div>
          }
        </div>
        }

        <!-- ── Recent Activity ── -->
        @if (activity().length > 0) {
        <div class="bg-white shadow-sm mb-6 p-5" style="border-radius:var(--radius-lg);">
          <h3 class="text-sm font-bold mb-4" style="color:var(--neutral-700);">Actividad Reciente</h3>
          <div class="flex flex-col gap-3">
            @for (e of activity(); track e.text) {
            <div class="flex items-center gap-2 text-sm" style="color:var(--neutral-600);">
              <span>{{ e.text }}</span>
              <span class="text-xs ml-auto" style="color:var(--neutral-400);">{{ e.time }}</span>
            </div>
            }
          </div>
        </div>
        }

        <!-- Header -->
        <div class="flex items-center justify-between mb-6">
          <h1 class="text-2xl font-bold" style="color:var(--neutral-700);">Dashboard Operativo</h1>
          <div class="flex gap-2">
            <button (click)="exportExcel()" class="px-4 py-2 text-sm font-medium rounded-lg transition-all hover:opacity-90"
                    style="background:var(--brand-primary-light);color:var(--brand-primary);border-radius:var(--radius-lg);">
              📊 Exportar Excel
            </button>
            <button (click)="exportPdf()" class="px-4 py-2 text-sm font-medium rounded-lg transition-all hover:opacity-90"
                    style="background:var(--brand-primary-light);color:var(--brand-primary);border-radius:var(--radius-lg);">
              📄 Exportar PDF
            </button>
          </div>
        </div>

        <!-- Filters -->
        <div class="grid grid-cols-4 gap-4 mb-6">
          <input type="date" [(ngModel)]="filters.startDate" (ngModelChange)="onFilterChange()"
                 class="px-3 py-2.5 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
          <input type="date" [(ngModel)]="filters.endDate" (ngModelChange)="onFilterChange()"
                 class="px-3 py-2.5 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
          <select [(ngModel)]="filters.priority" (ngModelChange)="onFilterChange()"
                  class="px-3 py-2.5 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
            <option value="">Prioridad</option>
            <option value="CRITICAL">Crítica</option>
            <option value="HIGH">Alta</option>
            <option value="MEDIUM">Media</option>
            <option value="LOW">Baja</option>
          </select>
          @if (!auth.isAgent()) {
          <div class="relative">
            <input list="agents-list" [(ngModel)]="filters.agent" (ngModelChange)="onFilterChange()"
                   placeholder="Agente"
                   class="w-full px-3 py-2.5 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
            <datalist id="agents-list">
              @for (a of agents(); track a.username) {
                <option [value]="a.username">{{ a.email }}</option>
              }
            </datalist>
          </div>
          }
        </div>

        @if (service.loading() || sprintLoading()) {
        <div class="text-center py-20">
          <div class="animate-spin rounded-full h-8 w-8 mx-auto" style="border:2px solid var(--neutral-200);border-top-color:var(--brand-primary);"></div>
          <p class="mt-3 text-sm" style="color:var(--neutral-600);">Cargando indicadores...</p>
        </div>
        } @else if (service.error(); as err) {
        <div class="text-center py-20">
          <p class="text-sm font-medium" style="color:var(--brand-error);">Error al cargar: {{ err }}</p>
          <button (click)="loadAnalytics()" class="mt-3 px-4 py-2 text-sm rounded-lg font-medium"
                  style="background:var(--brand-primary);color:white;">Reintentar</button>
        </div>
        } @else {
        <!-- ── Sprint load error ── -->
        @if (sprintLoadError(); as errMsg) {
        <div class="mb-6 p-4 rounded-lg" style="background:#fef2f2;color:var(--brand-error);">
          <p class="text-sm font-medium">{{ errMsg }}</p>
        </div>
        }

        <!-- ── KPI Cards (existing) ── -->
        @if (service.analytics(); as d) {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          <div class="p-5 bg-white shadow-sm" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">MTTR Promedio</p>
            <p class="mt-2 text-2xl font-bold" style="color:var(--neutral-700);">{{ formatMttr(d.mttrHours) }}</p>
            <p class="text-xs mt-1" style="color:var(--neutral-600);">Tiempo medio de resolución</p>
          </div>
          <div class="p-5 bg-white shadow-sm" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Cumplimiento SLA</p>
            <p class="mt-2 text-2xl font-bold" [style.color]="d.slaCompliancePercent >= 90 ? 'var(--brand-success)' : 'var(--brand-error)'">{{ d.slaCompliancePercent | number:'1.1-1' }}%</p>
            <p class="text-xs mt-1" style="color:var(--neutral-600);">{{ d.resolvedTickets }} tickets resueltos</p>
          </div>
          <div class="p-5 bg-white shadow-sm" style="border-radius:var(--radius-lg);">
            <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">CSAT Promedio</p>
            <p class="mt-2 text-2xl font-bold" style="color:var(--neutral-700);">{{ d.csatAverage | number:'1.1-1' }} / 5</p>
            <p class="text-xs mt-1" style="color:var(--neutral-600);">Satisfacción del cliente</p>
          </div>
        </div>
        }

        <!-- ── Active Sprints Section ── -->
        @if (projectsEnabled() && sprintsData().length > 0) {
        <div class="mb-6">
          <h2 class="text-lg font-semibold mb-4" style="color:var(--neutral-700);">Sprints Activos</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            @for (sprint of sprintsData(); track sprint.sprintId) {
            <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
              <div class="flex items-center justify-between mb-3">
                <div>
                  <p class="text-sm font-semibold" style="color:var(--neutral-700);">{{ sprint.sprintName }}</p>
                  <p class="text-xs" style="color:var(--neutral-500);">{{ sprint.projectName }}</p>
                </div>
                <span class="text-xs font-semibold px-2 py-1 rounded" style="border-radius:6px;background:var(--brand-primary-light);color:var(--brand-primary);">
                  {{ sprint.progressPercent | number:'1.0-0' }}%
                </span>
              </div>

              <div class="w-full h-2 bg-neutral-200 rounded-full mb-4 overflow-hidden" style="border-radius:99px;">
                <div class="h-full transition-all duration-500" [style.width.%]="sprint.progressPercent" style="background:var(--brand-primary);border-radius:99px;"></div>
              </div>

              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="p-2 rounded" style="background:#f3f4f6;">
                  <p class="text-xs font-bold" style="color:#6b7280;">{{ sprint.statusCounts.BACKLOG }}</p>
                  <p class="text-[10px]" style="color:#9ca3af;">Pendientes</p>
                </div>
                <div class="p-2 rounded" style="background:#fef3c7;">
                  <p class="text-xs font-bold" style="color:#d97706;">{{ sprint.statusCounts.TODO + sprint.statusCounts.IN_PROGRESS + sprint.statusCounts.QA }}</p>
                  <p class="text-[10px]" style="color:#d97706;">En curso</p>
                </div>
                <div class="p-2 rounded" style="background:#d1fae5;">
                  <p class="text-xs font-bold" style="color:#059669;">{{ sprint.statusCounts.DONE }}</p>
                  <p class="text-[10px]" style="color:#059669;">Completadas</p>
                </div>
              </div>

              <div class="mt-3 flex flex-wrap gap-1.5">
                @for (entry of statusEntries(sprint.statusCounts); track entry[0]) {
                  <span class="text-[10px] font-medium px-1.5 py-0.5 rounded" style="border-radius:4px;background:var(--neutral-50);color:var(--neutral-600);">
                    {{ entry[0] }}: {{ entry[1] }}
                  </span>
                }
              </div>
            </div>
            }
          </div>
        </div>
        }

        <!-- ── Existing Donut + Table row ── -->
        @if (service.analytics(); as d) {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-sm font-semibold mb-3" style="color:var(--neutral-700);">% Cumplimiento Global</p>
            <div class="flex justify-center">
              <canvas #donutCanvas width="220" height="220"></canvas>
            </div>
            <p class="text-center mt-3 text-sm font-medium" [style.color]="d.slaCompliancePercent >= 90 ? 'var(--brand-success)' : 'var(--brand-error)'">
              {{ d.slaCompliancePercent | number:'1.1-1' }}% dentro de SLA
            </p>
          </div>

          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-sm font-semibold mb-4" style="color:var(--neutral-700);">Resumen</p>
            <div class="space-y-4">
              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span style="color:var(--neutral-600);">Total tickets</span>
                  <span class="font-semibold" style="color:var(--neutral-700);">{{ d.totalTickets }}</span>
                </div>
                <div class="flex justify-between text-sm mb-1">
                  <span style="color:var(--neutral-600);">Abiertos</span>
                  <span class="font-semibold" style="color:var(--brand-error);">{{ d.openTickets }}</span>
                </div>
                <div class="flex justify-between text-sm mb-1">
                  <span style="color:var(--neutral-600);">Resueltos</span>
                  <span class="font-semibold" style="color:var(--brand-success);">{{ d.resolvedTickets }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="bg-white shadow-sm p-5" style="border-radius:var(--radius-lg);">
            <p class="text-sm font-semibold mb-4" style="color:var(--neutral-700);">Incumplimientos</p>
            <p class="text-3xl font-bold" style="color:var(--brand-error);">{{ (d.breachedTickets?.length ?? 0) }}</p>
            <p class="text-xs mt-1" style="color:var(--neutral-600);">tickets fuera de SLA</p>
          </div>
        </div>

        <!-- Breached Tickets Table -->
        <div class="bg-white shadow-sm overflow-hidden mb-6" style="border-radius:var(--radius-lg);">
          <div style="background:var(--brand-primary-light);padding:12px 20px;">
            <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">Tickets con Incumplimiento</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr style="background:var(--brand-primary-light);">
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">ID</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Título</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Prioridad</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Agente</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Creado</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">SLA Límite</th>
                  <th class="text-right px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Horas excedidas</th>
                </tr>
              </thead>
              <tbody class="divide-y" style="border-color:var(--neutral-100);">
                @for (t of d.breachedTickets ?? []; track t.id) {
                <tr class="hover:bg-gray-50 transition-colors">
                  <td class="px-5 py-3.5 font-medium">
                    <a [routerLink]="['/admin/tickets', t.id]"
                       class="hover:underline" style="color:var(--brand-primary);">
                      #{{ t.id }}
                    </a>
                  </td>
                  <td class="px-5 py-3.5" style="color:var(--neutral-600);">{{ t.title }}</td>
                  <td class="px-5 py-3.5">
                    <span class="text-xs font-semibold px-2 py-1 rounded" style="border-radius:6px;"
                          [style.background]="priorityBg(t.priority)" [style.color]="priorityColor(t.priority)">
                      {{ t.priority }}
                    </span>
                  </td>
                  <td class="px-5 py-3.5" style="color:var(--neutral-600);">{{ t.assignedTo || '—' }}</td>
                  <td class="px-5 py-3.5" style="color:var(--neutral-600);">{{ t.createdAt }}</td>
                  <td class="px-5 py-3.5" style="color:var(--neutral-600);">{{ t.slaDeadline }}</td>
                  <td class="px-5 py-3.5 text-right font-semibold" style="color:var(--brand-error);">{{ t.hoursExceeded | number:'1.1-1' }}h</td>
                </tr>
                } @empty {
                <tr>
                  <td colspan="7" class="px-5 py-12 text-center text-sm" style="color:var(--neutral-400);">
                    No hay tickets con incumplimiento SLA
                  </td>
                </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        }

        <!-- ── Top 10 Overdue Tasks ── -->
        @if (projectsEnabled() && overdueTasks().length > 0) {
        <div class="bg-white shadow-sm overflow-hidden" style="border-radius:var(--radius-lg);">
          <div style="background:#fef2f2;padding:12px 20px;">
            <h3 class="text-sm font-semibold" style="color:var(--brand-error);">Top 10 Tareas Vencidas</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr style="background:#fef2f2;">
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-error);">Título</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-error);">Proyecto</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-error);">Sprint</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-error);">Vencimiento</th>
                  <th class="text-center px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-error);">Días vencido</th>
                  <th class="text-left px-5 py-3 text-xs font-semibold uppercase" style="color:var(--brand-error);">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-y" style="border-color:var(--neutral-100);">
                @for (t of overdueTasks(); track trackByTitle(t)) {
                <tr class="hover:bg-gray-50 transition-colors">
                  <td class="px-5 py-3.5 font-medium" style="color:var(--neutral-700);">{{ t.title }}</td>
                  <td class="px-5 py-3.5" style="color:var(--neutral-600);">{{ t.projectName }}</td>
                  <td class="px-5 py-3.5" style="color:var(--neutral-600);">{{ t.sprintName }}</td>
                  <td class="px-5 py-3.5" style="color:var(--neutral-600);">{{ t.dueDate }}</td>
                  <td class="px-5 py-3.5 text-center font-semibold" style="color:var(--brand-error);">{{ t.daysOverdue }} días</td>
                  <td class="px-5 py-3.5">
                    <span class="text-xs font-semibold px-2 py-1 rounded" style="border-radius:6px;background:var(--neutral-50);color:var(--neutral-600);">
                      {{ statusLabel(t.status) }}
                    </span>
                  </td>
                </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        }
        }
      </div>
    </div>
  `
})
export class OperationalDashboardComponent implements OnInit, AfterViewInit {
  @ViewChild('donutCanvas') donutCanvas!: ElementRef<HTMLCanvasElement>;
  service = inject(DashboardService);
  auth = inject(AuthService);
  private agentService = inject(AgentTicketService);
  private api = inject(ApiService);
  private platformId = inject(PLATFORM_ID);
  private theme = inject(TenantThemeService);
  private tenantService = inject(TenantService);
  private superAdminService = inject(SuperAdminService);
  private platform = inject(PlatformService);
  private chartInstance: any = null;
  readonly agents = signal<{ username: string; email: string }[]>([]);

  readonly sprintsData = signal<SprintDashboardData[]>([]);
  readonly overdueTasks = signal<OverdueTaskItem[]>([]);
  readonly sprintLoading = signal(false);
  readonly sprintLoadError = signal('');

  readonly companyConfig = this.theme.config;
  readonly companyName = this.theme.tenantName;
  readonly companyLogo = this.theme.logoUrl;
  readonly platformLogoUrl = this.platform.platformLogoUrl;
  readonly myModules = signal<Record<string, boolean>>({});
  readonly uploadingLogo = signal(false);
  readonly projectsEnabled = this.tenantService.projectsEnabled;

  readonly tenantsList = signal<SuperAdminTenant[]>([]);
  readonly tenantsLoading = signal(false);
  readonly superModules = this.superAdminService.moduleStatuses;
  readonly sortField = signal('nombre');
  readonly sortOrder = signal(1);

  readonly companyPlan = computed(() => {
    const slug = this.companyConfig()?.slug?.value;
    if (slug === 'tsx') return 'Enterprise';
    if (slug === 'softlond') return 'Business';
    return 'Starter';
  });

  readonly activity = signal([
    { text: 'Bienvenido al panel de administración', time: 'ahora' },
    { text: 'Dashboard operativo cargado correctamente', time: 'ahora' },
  ]);

  readonly sortedTenants = computed(() => {
    const list = [...this.tenantsList()];
    list.sort((a: any, b: any) => {
      const av = a[this.sortField()];
      const bv = b[this.sortField()];
      if (typeof av === 'string') return this.sortOrder() * av.localeCompare(bv);
      return this.sortOrder() * (av - bv);
    });
    return list;
  });

  filters: AnalyticsFilters = {
    startDate: new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    priority: '',
    category: '',
    agent: ''
  };

  ngOnInit(): void {
    if (!this.auth.isAgent()) {
      this.agentService.listAgents().subscribe(a => this.agents.set(a));
    }
    this.loadAnalytics();
    this.loadSprintData();
    this.loadCompanyData();
    if (this.auth.isSuperAdmin()) {
      this.loadTenants();
    }
  }

  ngAfterViewInit(): void {
  }

  onFilterChange(): void {
    this.loadAnalytics();
  }

  loadCompanyData(): void {
    this.tenantService.fetchMyModules().subscribe(modules => {
      const map: Record<string, boolean> = {};
      for (const m of modules) {
        map[m.module] = m.enabled;
      }
      this.myModules.set(map);
    });
  }

  loadTenants(): void {
    this.tenantsLoading.set(true);
    this.superAdminService.fetchTenants().subscribe(tenants => {
      this.tenantsList.set(tenants);
      this.tenantsLoading.set(false);
    });
    this.superAdminService.fetchProjectModules().subscribe();
  }

  onUploadLogo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    this.uploadingLogo.set(true);
    const slug = this.companyConfig()?.slug?.value;
    if (!slug) {
      this.uploadingLogo.set(false);
      return;
    }
    this.tenantService.uploadLogo(slug, file).subscribe({
      next: () => {
        this.uploadingLogo.set(false);
        input.value = '';
        this.theme.loadConfig(slug).subscribe();
      },
      error: () => {
        this.uploadingLogo.set(false);
        input.value = '';
      }
    });
  }

  toggleProjectModule(tenant: SuperAdminTenant, enabled: boolean): void {
    const msg = enabled
      ? `¿Activar el módulo de Proyectos para ${tenant.nombre ?? tenant.tenantId}?`
      : `¿Desactivar el módulo de Proyectos para ${tenant.nombre ?? tenant.tenantId}?`;
    if (confirm(msg)) {
      this.superAdminService.toggleProjectModule(tenant.id, enabled).subscribe(() => {
        this.superAdminService.updateModuleLocally(tenant.tenantId, enabled);
      });
    }
  }

  onUploadPlatformLogo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    this.platform.uploadLogo(file).subscribe({
      next: () => { input.value = ''; },
      error: () => { input.value = ''; }
    });
  }

  loadAnalytics(): void {
    this.service.fetchAnalytics(
      this.filters.startDate,
      this.filters.endDate,
      this.filters.priority,
      this.filters.agent
    ).subscribe({
      next: () => {
        if (isPlatformBrowser(this.platformId)) {
          setTimeout(() => this.renderDonut(), 100);
        }
      }
    });
  }

  loadSprintData(): void {
    this.sprintLoading.set(true);
    this.sprintLoadError.set('');

    this.api.getProjects().pipe(
      switchMap(projects => {
        if (projects.length === 0) {
          this.sprintLoading.set(false);
          return of(null);
        }
        const projectMap = new Map(projects.map(p => [p.id, p.name]));
        const sprintCalls = projects.map(project =>
          this.api.getSprintsByProject(project.id).pipe(
            map(sprints => ({ projectId: project.id, projectName: project.name, sprints })),
            catchError(err => {
              console.error(`[Dashboard] Error loading sprints for project ${project.id}:`, err);
              return of({ projectId: project.id, projectName: project.name, sprints: [] });
            })
          )
        );
        return forkJoin(sprintCalls).pipe(
          map(results => ({ projectMap, results }))
        );
      }),
      switchMap(ctx => {
        if (!ctx) return of(null);

        const { projectMap, results } = ctx;
        const activeSprints: { sprint: Sprint; projectId: string; projectName: string }[] = [];

        for (const r of results) {
          for (const s of r.sprints) {
            if (s.status === 'ACTIVE') {
              activeSprints.push({ sprint: s, projectId: r.projectId, projectName: r.projectName });
            }
          }
        }

        if (activeSprints.length === 0) {
          this.sprintLoading.set(false);
          return of(null);
        }

        const taskCalls = activeSprints.map(({ sprint, projectId, projectName }) =>
          this.api.getTasksBySprintId(sprint.id).pipe(
            map(tasks => ({ sprint, projectId, projectName, tasks })),
            catchError(err => {
              console.error(`[Dashboard] Error loading tasks for sprint ${sprint.id}:`, err);
              return of({ sprint, projectId, projectName, tasks: [] });
            })
          )
        );
        return forkJoin(taskCalls).pipe(
          map(taskResults => ({ projectMap, taskResults }))
        );
      }),
      catchError(err => {
        console.error('[Dashboard] Error loading sprint data:', err);
        this.sprintLoadError.set('Error al cargar datos de proyectos y sprints');
        this.sprintLoading.set(false);
        return of(null);
      })
    ).subscribe(ctx => {
      if (!ctx) return;

      const { projectMap, taskResults } = ctx;
      const allSprintData: SprintDashboardData[] = [];
      const allTasks: { task: ProjectTask; projectName: string; sprintName: string }[] = [];

      for (const { sprint, projectId, projectName, tasks } of taskResults) {
        const statusCounts: Record<TaskStatus, number> = {
          BACKLOG: 0, TODO: 0, IN_PROGRESS: 0, QA: 0, DONE: 0, CANCELLED: 0
        };
        for (const task of tasks) {
          statusCounts[task.status] = (statusCounts[task.status] || 0) + 1;
        }
        const total = tasks.length;
        const done = statusCounts.DONE;
        allSprintData.push({
          sprintId: sprint.id,
          sprintName: sprint.name,
          projectName: projectMap.get(projectId) || projectName,
          statusCounts,
          totalTasks: total,
          completedTasks: done,
          progressPercent: total > 0 ? Math.round((done / total) * 100) : 0
        });

        for (const task of tasks) {
          if (task.dueDate && task.status !== 'DONE' && task.status !== 'CANCELLED') {
            const due = new Date(task.dueDate);
            const now = new Date();
            const diff = due.getTime() - now.getTime();
            if (diff < 0) {
              allTasks.push({
                task,
                projectName: projectMap.get(projectId) || projectName,
                sprintName: sprint.name
              });
            }
          }
        }
      }

      allTasks.sort((a, b) =>
        new Date(a.task.dueDate!).getTime() - new Date(b.task.dueDate!).getTime()
      );
      this.overdueTasks.set(allTasks.slice(0, 10).map(t => ({
        title: t.task.title,
        projectName: t.projectName,
        sprintName: t.sprintName,
        dueDate: t.task.dueDate!,
        daysOverdue: Math.floor((Date.now() - new Date(t.task.dueDate!).getTime()) / 86400000),
        status: t.task.status
      })));
      this.sprintsData.set(allSprintData);
      this.sprintLoading.set(false);
    });
  }

  statusEntries(counts: Record<string, number>): [string, number][] {
    return Object.entries(counts).filter(([_, v]) => v > 0);
  }

  statusLabel(status: TaskStatus): string {
    const labels: Record<TaskStatus, string> = {
      BACKLOG: 'Backlog', TODO: 'Por hacer', IN_PROGRESS: 'En progreso',
      QA: 'QA', DONE: 'Completada', CANCELLED: 'Cancelada'
    };
    return labels[status] || status;
  }

  trackByTitle(t: OverdueTaskItem): string {
    return t.title + t.projectName + t.sprintName;
  }

  private renderDonut(): void {
    const d = this.service.analytics();
    if (!d || !this.donutCanvas) return;
    const ctx = this.donutCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const Chart = (window as any).Chart;
    if (!Chart) return;

    if (this.chartInstance) this.chartInstance.destroy();

    this.chartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Cumplido', 'Incumplido'],
        datasets: [{
          data: [d.slaCompliancePercent, Math.max(0, 100 - d.slaCompliancePercent)],
          backgroundColor: ['var(--brand-success)', 'var(--brand-error)'],
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: false,
        cutout: '70%',
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  formatMttr(hours: number): string {
    if (hours < 1) return Math.round(hours * 60) + ' min';
    if (hours < 24) return hours.toFixed(1) + ' h';
    return (hours / 24).toFixed(1) + ' días';
  }

  priorityBg(p: string): string {
    const m: Record<string, string> = { CRITICAL: 'var(--brand-error-light)', HIGH: 'var(--brand-warning)', MEDIUM: 'var(--brand-success-light)', LOW: 'var(--neutral-50)' };
    return m[p] || 'var(--neutral-50)';
  }
  priorityColor(p: string): string {
    const m: Record<string, string> = { CRITICAL: 'var(--brand-error)', HIGH: 'var(--brand-warning)', MEDIUM: 'var(--brand-success)', LOW: 'var(--neutral-600)' };
    return m[p] || 'var(--neutral-600)';
  }

  formatDate(d: Date): string {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return dd + '/' + mm + '/' + yyyy;
  }

  exportExcel(): void {
    const XLSX = (window as any).XLSX;
    const d = this.service.analytics();
    if (!XLSX || !d) return;
    const rows = d.breachedTickets.map(t => ({
      ID: t.id,
      Título: t.title,
      Prioridad: t.priority,
      Agente: t.assignedTo,
      Creado: t.createdAt,
      'SLA Límite': t.slaDeadline,
      'Horas excedidas': t.hoursExceeded.toFixed(1)
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Incumplimientos');
    const fecha = this.formatDate(new Date());
    XLSX.writeFile(wb, `reporte_incumplimientos_${fecha}.xlsx`);
  }

  exportPdf(): void {
    const d = this.service.analytics();
    if (!d) return;
    const { jsPDF } = (window as any).jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    doc.setFontSize(16);
    doc.setTextColor(132, 84, 209);
    doc.text('Reporte de Incumplimientos SLA - TSX', 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('Generado: ' + this.formatDate(new Date()), 14, 28);

    const rows = d.breachedTickets.map(t => [
      String(t.id), t.title, t.priority, t.assignedTo || '—',
      t.createdAt, t.slaDeadline, t.hoursExceeded.toFixed(1) + 'h'
    ]);

    (doc as any).autoTable({
      startY: 34,
      head: [['ID', 'Título', 'Prioridad', 'Agente', 'Creado', 'SLA Límite', 'Horas exced.']],
      body: rows,
      theme: 'grid',
      headStyles: { fillColor: [132, 84, 209], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 10 },
        1: { cellWidth: 70 },
        6: { cellWidth: 22, halign: 'right' }
      }
    });

    const fecha = this.formatDate(new Date());
    doc.save(`reporte_incumplimientos_${fecha}.pdf`);
  }
}
