import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TicketReportService } from '../../services/ticket-report.service';
import { AgentTicketService } from '../../services/agent-ticket.service';
import { TicketReportFilters, TicketReportDTO } from '../../models/ticket-report.model';

@Component({
  selector: 'app-ticket-report',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen p-6" style="background:var(--neutral-50);">
      <div class="max-w-7xl mx-auto">

        <div class="flex items-center justify-between mb-6">
          <h1 class="text-2xl font-bold" style="color:var(--neutral-700);">Reporte de Tickets</h1>
          <button (click)="exportExcel()"
                  class="px-4 py-2 text-sm font-medium rounded-lg transition-all hover:opacity-90"
                  style="background:var(--brand-primary-light);color:var(--brand-primary);border-radius:var(--radius-lg);">
            Exportar Excel
          </button>
        </div>

        <!-- Filters -->
        <div class="bg-white shadow-sm p-5 mb-6" style="border-radius:var(--radius-lg);">
          <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-4">
            <div>
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Fecha inicio</label>
              <input type="date" [(ngModel)]="filters.startDate"
                     class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Fecha fin</label>
              <input type="date" [(ngModel)]="filters.endDate"
                     class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Agente</label>
              <select [(ngModel)]="filters.assignedTo"
                      class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
                <option value="">Todos</option>
                @for (a of agents(); track a.username) {
                    <option [value]="a.username">{{ a.nombre || a.username.split('@')[0] || a.username }}</option>
                }
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Calif. mín</label>
              <select [(ngModel)]="filters.ratingMin"
                      class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
                <option [ngValue]="null">—</option>
                <option [ngValue]="1">1</option>
                <option [ngValue]="2">2</option>
                <option [ngValue]="3">3</option>
                <option [ngValue]="4">4</option>
                <option [ngValue]="5">5</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Calif. máx</label>
              <select [(ngModel)]="filters.ratingMax"
                      class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
                <option [ngValue]="null">—</option>
                <option [ngValue]="1">1</option>
                <option [ngValue]="2">2</option>
                <option [ngValue]="3">3</option>
                <option [ngValue]="4">4</option>
                <option [ngValue]="5">5</option>
              </select>
            </div>
            <div class="flex items-end">
              <button (click)="applyFilters()"
                      class="w-full px-4 py-2 text-sm font-medium rounded-lg transition-all hover:opacity-90"
                      style="background:var(--brand-primary);color:white;border-radius:var(--radius-lg);">
                Aplicar Filtros
              </button>
            </div>
          </div>

          <!-- Status / Priority / Source checkboxes -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase mb-2" style="color:var(--neutral-500);">Estado</label>
              <div class="flex flex-wrap gap-3">
                @for (s of statusOptions; track s.value) {
                  <label class="flex items-center gap-1.5 text-sm cursor-pointer" style="color:var(--neutral-600);">
                    <input type="checkbox" [checked]="filters.status.includes(s.value)"
                           (change)="toggleFilter('status', s.value)" class="rounded">
                    {{ s.label }}
                  </label>
                }
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-2" style="color:var(--neutral-500);">Prioridad</label>
              <div class="flex flex-wrap gap-3">
                @for (p of priorityOptions; track p.value) {
                  <label class="flex items-center gap-1.5 text-sm cursor-pointer" style="color:var(--neutral-600);">
                    <input type="checkbox" [checked]="filters.priority.includes(p.value)"
                           (change)="toggleFilter('priority', p.value)" class="rounded">
                    {{ p.label }}
                  </label>
                }
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-2" style="color:var(--neutral-500);">Origen</label>
              <div class="flex flex-wrap gap-3">
                @for (s of sourceOptions; track s.value) {
                  <label class="flex items-center gap-1.5 text-sm cursor-pointer" style="color:var(--neutral-600);">
                    <input type="checkbox" [checked]="filters.source.includes(s.value)"
                           (change)="toggleFilter('source', s.value)" class="rounded">
                    {{ s.label }}
                  </label>
                }
              </div>
            </div>
          </div>

          <!-- Duration filter row -->
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div>
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Duración mín (horas)</label>
              <input type="number" min="0" step="0.5" [(ngModel)]="filters.durationMin"
                     class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);"
                     placeholder="0">
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Duración máx (horas)</label>
              <input type="number" min="0" step="0.5" [(ngModel)]="filters.durationMax"
                     class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);"
                     placeholder="999">
            </div>
          </div>
        </div>

        <!-- Report content -->
        @if (loading()) {
          <div class="text-center py-20">
            <div class="animate-spin rounded-full h-8 w-8 mx-auto" style="border:2px solid var(--neutral-200);border-top-color:var(--brand-primary);"></div>
            <p class="mt-3 text-sm" style="color:var(--neutral-600);">Generando reporte...</p>
          </div>
        } @else if (report(); as r) {
          <!-- Summary cards -->
          <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
            <div class="bg-white shadow-sm p-4 text-center" style="border-radius:var(--radius-lg);">
              <p class="text-xs font-semibold uppercase" style="color:var(--neutral-500);">Total</p>
              <p class="text-xl font-bold mt-1" style="color:var(--neutral-700);">{{ r.summary.total }}</p>
            </div>
            <div class="bg-white shadow-sm p-4 text-center" style="border-radius:var(--radius-lg);">
              <p class="text-xs font-semibold uppercase" style="color:var(--neutral-500);">Abiertos</p>
              <p class="text-xl font-bold mt-1" style="color:var(--brand-error);">{{ r.summary.open }}</p>
            </div>
            <div class="bg-white shadow-sm p-4 text-center" style="border-radius:var(--radius-lg);">
              <p class="text-xs font-semibold uppercase" style="color:var(--neutral-500);">En Progreso</p>
              <p class="text-xl font-bold mt-1" style="color:var(--brand-warning);">{{ r.summary.inProgress }}</p>
            </div>
            <div class="bg-white shadow-sm p-4 text-center" style="border-radius:var(--radius-lg);">
              <p class="text-xs font-semibold uppercase" style="color:var(--neutral-500);">Resueltos</p>
              <p class="text-xl font-bold mt-1" style="color:var(--brand-success);">{{ r.summary.resolved }}</p>
            </div>
            <div class="bg-white shadow-sm p-4 text-center" style="border-radius:var(--radius-lg);">
              <p class="text-xs font-semibold uppercase" style="color:var(--neutral-500);">Cerrados</p>
              <p class="text-xl font-bold mt-1" style="color:var(--neutral-600);">{{ r.summary.closed }}</p>
            </div>
            <div class="bg-white shadow-sm p-4 text-center" style="border-radius:var(--radius-lg);">
              <p class="text-xs font-semibold uppercase" style="color:var(--neutral-500);">CSAT Prom.</p>
              <p class="text-xl font-bold mt-1" style="color:var(--neutral-700);">{{ r.summary.avgCsat | number:'1.1-1' }}</p>
            </div>
            <div class="bg-white shadow-sm p-4 text-center" style="border-radius:var(--radius-lg);">
              <p class="text-xs font-semibold uppercase" style="color:var(--neutral-500);">MTTR</p>
              <p class="text-xl font-bold mt-1" style="color:var(--neutral-700);">{{ formatHours(r.summary.avgMttrHours) }}</p>
            </div>
            <div class="bg-white shadow-sm p-4 text-center" style="border-radius:var(--radius-lg);">
              <p class="text-xs font-semibold uppercase" style="color:var(--neutral-500);">SLA</p>
              <p class="text-xl font-bold mt-1" [style.color]="r.summary.slaCompliancePercent >= 90 ? 'var(--brand-success)' : 'var(--brand-error)'">
                {{ r.summary.slaCompliancePercent | number:'1.1-1' }}%
              </p>
            </div>
          </div>

          <!-- Tickets table -->
          <div class="bg-white shadow-sm overflow-hidden" style="border-radius:var(--radius-lg);">
            <div style="background:var(--brand-primary-light);padding:12px 20px;">
              <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">
                Tickets ({{ r.tickets.length }})
              </h3>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead>
                  <tr style="background:var(--brand-primary-light);">
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">ID</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Título</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Estado</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Prioridad</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Origen</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Creado por</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Asignado a</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Creado</th>
                    <th class="text-right px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Duración</th>
                    <th class="text-center px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">CSAT</th>
                  </tr>
                </thead>
                <tbody class="divide-y" style="border-color:var(--neutral-100);">
                  @for (t of r.tickets; track t.id) {
                    <tr class="hover:bg-gray-50 transition-colors">
                      <td class="px-3 py-3 font-medium">
                        <a [routerLink]="['/admin/tickets', t.id]"
                           class="hover:underline" style="color:var(--brand-primary);">
                          #{{ t.id }}
                        </a>
                      </td>
                      <td class="px-3 py-3 max-w-xs truncate" style="color:var(--neutral-700);">{{ t.title }}</td>
                      <td class="px-3 py-3">
                        <span class="text-xs font-semibold px-2 py-1 rounded" style="border-radius:6px;"
                              [style.background]="statusBg(t.status)" [style.color]="statusColor(t.status)">
                          {{ statusLabel(t.status) }}
                        </span>
                      </td>
                      <td class="px-3 py-3">
                        <span class="text-xs font-semibold px-2 py-1 rounded" style="border-radius:6px;"
                              [style.background]="priorityBg(t.priority)" [style.color]="priorityColor(t.priority)">
                          {{ t.priority }}
                        </span>
                      </td>
                      <td class="px-3 py-3" style="color:var(--neutral-600);">{{ t.source }}</td>
                      <td class="px-3 py-3" style="color:var(--neutral-600);">{{ t.createdBy }}</td>
                      <td class="px-3 py-3" style="color:var(--neutral-600);">{{ t.assignedTo || '—' }}</td>
                      <td class="px-3 py-3 whitespace-nowrap" style="color:var(--neutral-600);">{{ t.createdAt }}</td>
                      <td class="px-3 py-3 text-right whitespace-nowrap" style="color:var(--neutral-600);">{{ formatHours(t.durationHours) }}</td>
                      <td class="px-3 py-3 text-center">
                        @if (t.csatScore != null) {
                          <span class="text-sm font-semibold"
                                [style.color]="t.csatScore >= 4 ? 'var(--brand-success)' : t.csatScore >= 3 ? 'var(--brand-warning)' : 'var(--brand-error)'">
                            {{ t.csatScore }}/5
                          </span>
                        } @else {
                          <span style="color:var(--neutral-300);">—</span>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="10" class="px-5 py-12 text-center text-sm" style="color:var(--neutral-400);">
                        No se encontraron tickets con los filtros aplicados
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class TicketReportComponent implements OnInit {
  private service = inject(TicketReportService);
  private agentService = inject(AgentTicketService);

  loading = this.service.loading;
  report = this.service.report;
  agents = signal<{ username: string; email: string; nombre: string }[]>([]);

  readonly statusOptions = [
    { value: 'OPEN', label: 'Abierto' },
    { value: 'IN_PROGRESS', label: 'En Progreso' },
    { value: 'RESOLVED', label: 'Resuelto' },
    { value: 'CLOSED', label: 'Cerrado' },
    { value: 'URGENT', label: 'Urgente' },
  ];

  readonly priorityOptions = [
    { value: 'CRITICAL', label: 'Crítica' },
    { value: 'HIGH', label: 'Alta' },
    { value: 'MEDIUM', label: 'Media' },
    { value: 'LOW', label: 'Baja' },
  ];

  readonly sourceOptions = [
    { value: 'API', label: 'API' },
    { value: 'WEB', label: 'Web' },
    { value: 'WHATSAPP', label: 'WhatsApp' },
    { value: 'EMAIL', label: 'Email' },
  ];

  filters: TicketReportFilters = {
    startDate: '',
    endDate: '',
    status: [],
    priority: [],
    source: [],
    assignedTo: '',
    ratingMin: null,
    ratingMax: null,
    durationMin: null,
    durationMax: null,
  };

  ngOnInit(): void {
    this.agentService.listAgents().subscribe(a => this.agents.set(a));
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 86400000);
    this.filters.startDate = start.toISOString().split('T')[0];
    this.filters.endDate = end.toISOString().split('T')[0];
    this.applyFilters();
  }

  applyFilters(): void {
    this.service.fetchReport(this.filters).subscribe();
  }

  toggleFilter(field: 'status' | 'priority' | 'source', value: string): void {
    const arr = this.filters[field];
    const idx = arr.indexOf(value);
    if (idx >= 0) {
      arr.splice(idx, 1);
    } else {
      arr.push(value);
    }
  }

  statusLabel(s: string): string {
    const m: Record<string, string> = {
      OPEN: 'Abierto', IN_PROGRESS: 'En Progreso',
      RESOLVED: 'Resuelto', CLOSED: 'Cerrado', URGENT: 'Urgente'
    };
    return m[s] || s;
  }

  statusBg(s: string): string {
    const m: Record<string, string> = {
      OPEN: 'var(--brand-error-light)',
      IN_PROGRESS: 'var(--brand-warning)',
      RESOLVED: 'var(--brand-success-light)',
      CLOSED: 'var(--neutral-100)',
      URGENT: 'var(--brand-error)'
    };
    return m[s] || 'var(--neutral-50)';
  }

  statusColor(s: string): string {
    const m: Record<string, string> = {
      OPEN: 'var(--brand-error)',
      IN_PROGRESS: 'var(--brand-warning)',
      RESOLVED: 'var(--brand-success)',
      CLOSED: 'var(--neutral-600)',
      URGENT: 'white'
    };
    return m[s] || 'var(--neutral-600)';
  }

  priorityBg(p: string): string {
    const m: Record<string, string> = {
      CRITICAL: 'var(--brand-error-light)',
      HIGH: 'var(--brand-warning)',
      MEDIUM: 'var(--brand-success-light)',
      LOW: 'var(--neutral-50)'
    };
    return m[p] || 'var(--neutral-50)';
  }

  priorityColor(p: string): string {
    const m: Record<string, string> = {
      CRITICAL: 'var(--brand-error)',
      HIGH: 'var(--brand-warning)',
      MEDIUM: 'var(--brand-success)',
      LOW: 'var(--neutral-600)'
    };
    return m[p] || 'var(--neutral-600)';
  }

  formatHours(h: number): string {
    if (h == null || isNaN(h)) return '—';
    if (h < 1) return Math.round(h * 60) + ' min';
    if (h < 24) return h.toFixed(1) + ' h';
    return (h / 24).toFixed(1) + ' días';
  }

  exportExcel(): void {
    const XLSX = (window as any).XLSX;
    const r = this.report();
    if (!XLSX || !r) return;

    const rows = r.tickets.map(t => ({
      ID: t.id,
      Título: t.title,
      Estado: this.statusLabel(t.status),
      Prioridad: t.priority,
      Origen: t.source,
      'Creado por': t.createdBy,
      'Asignado a': t.assignedTo || '',
      Creado: t.createdAt,
      Actualizado: t.updatedAt,
      Duración: this.formatHours(t.durationHours),
      CSAT: t.csatScore != null ? t.csatScore + '/5' : '',
      SLA: t.slaPriority || '',
    }));

    const summaryRows = [
      { '': '', 'Métrica': 'Total', 'Valor': r.summary.total },
      { '': '', 'Métrica': 'Abiertos', 'Valor': r.summary.open },
      { '': '', 'Métrica': 'En Progreso', 'Valor': r.summary.inProgress },
      { '': '', 'Métrica': 'Resueltos', 'Valor': r.summary.resolved },
      { '': '', 'Métrica': 'Cerrados', 'Valor': r.summary.closed },
      { '': '', 'Métrica': 'CSAT Promedio', 'Valor': r.summary.avgCsat.toFixed(1) },
      { '': '', 'Métrica': 'MTTR (horas)', 'Valor': r.summary.avgMttrHours.toFixed(1) },
      { '': '', 'Métrica': 'Cumplimiento SLA', 'Valor': r.summary.slaCompliancePercent.toFixed(1) + '%' },
    ];

    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

    const wsTickets = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, wsTickets, 'Tickets');

    const fecha = new Date().toLocaleDateString('es-CL').replace(/\//g, '-');
    XLSX.writeFile(wb, `reporte_tickets_${fecha}.xlsx`);
  }
}
