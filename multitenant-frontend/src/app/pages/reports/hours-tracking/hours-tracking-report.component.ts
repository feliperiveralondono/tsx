import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, HoursTrackingFilter, HoursTrackingPageResponse } from '../../../core/services/api.service';
import type { Project, ProjectMember } from '../../../core/types/domain.types';

@Component({
  selector: 'app-hours-tracking-report',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen p-6" style="background:var(--neutral-50);">
      <div class="max-w-7xl mx-auto">

        <div class="flex items-center justify-between mb-6">
          <h1 class="text-2xl font-bold" style="color:var(--neutral-700);">Seguimiento de Horas</h1>
          <button (click)="exportExcel()" [disabled]="exporting()"
                  class="px-4 py-2 text-sm font-medium rounded-lg transition-all hover:opacity-90 flex items-center gap-2"
                  style="background:var(--brand-success);color:white;border-radius:var(--radius-lg);">
            @if (exporting()) {
              <span class="inline-block w-4 h-4 rounded-full animate-spin"
                    style="border:2px solid rgba(255,255,255,0.3);border-top-color:white;"></span>
            }
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Exportar Excel
          </button>
        </div>

        <!-- Filters -->
        <div class="bg-white shadow-sm p-5 mb-6" style="border-radius:var(--radius-lg);">
          <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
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
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Proyecto</label>
              <select [(ngModel)]="filters.projectId" (change)="onProjectChange()"
                      class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
                <option value="">Todos</option>
                @for (p of projects(); track p.id) {
                  <option [value]="p.id">{{ p.name }}</option>
                }
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1" style="color:var(--neutral-500);">Miembro</label>
              <select [(ngModel)]="filters.userId"
                      class="w-full px-3 py-2 text-sm border rounded-lg" style="border-color:var(--neutral-200);border-radius:var(--radius-lg);">
                <option value="">Todos</option>
                @for (m of members(); track m.userId) {
                  <option [value]="m.userId">{{ m.userName || m.userId }}</option>
                }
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
        </div>

        <!-- Table -->
        @if (loading()) {
          <div class="text-center py-20">
            <div class="animate-spin rounded-full h-8 w-8 mx-auto" style="border:2px solid var(--neutral-200);border-top-color:var(--brand-primary);"></div>
            <p class="mt-3 text-sm" style="color:var(--neutral-600);">Cargando reporte...</p>
          </div>
        } @else {
          <div class="bg-white shadow-sm overflow-hidden" style="border-radius:var(--radius-lg);">
            <div style="background:var(--brand-primary-light);padding:12px 20px;">
              <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">
                Registros ({{ data().totalElements }})
              </h3>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead>
                  <tr style="background:var(--brand-primary-light);">
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Proyecto</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Tarea / Actividad</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Usuario</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Fecha y Hora</th>
                    <th class="text-right px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Horas Reportadas</th>
                    <th class="text-right px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">% Avance</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Fecha Inicio</th>
                    <th class="text-left px-3 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Fecha Entrega</th>
                  </tr>
                </thead>
                <tbody class="divide-y" style="border-color:var(--neutral-100);">
                  @for (row of data().content; track $index) {
                    <tr class="hover:bg-gray-50 transition-colors">
                      <td class="px-3 py-3 font-medium" style="color:var(--neutral-700);">{{ row.projectName }}</td>
                      <td class="px-3 py-3 max-w-xs" style="color:var(--neutral-600);">
                        <div class="font-medium" style="color:var(--neutral-700);">{{ row.taskTitle }}</div>
                        @if (row.activity) {
                          <div class="text-xs mt-0.5" style="color:var(--neutral-400);">{{ row.activity }}</div>
                        }
                      </td>
                      <td class="px-3 py-3" style="color:var(--neutral-600);">{{ row.userId }}</td>
                      <td class="px-3 py-3 whitespace-nowrap" style="color:var(--neutral-600);">{{ formatDate(row.createdAt) }}</td>
                      <td class="px-3 py-3 text-right whitespace-nowrap" style="color:var(--neutral-600);">{{ formatHours(row.timeSpentMinutes) }}</td>
                      <td class="px-3 py-3 text-right whitespace-nowrap">
                        @if (row.percentage != null) {
                          <span class="text-sm font-semibold"
                                [style.color]="row.percentage >= 100 ? 'var(--brand-error)' : row.percentage >= 80 ? 'var(--brand-warning)' : 'var(--brand-success)'">
                            {{ row.percentage | number:'1.1-1' }}%
                          </span>
                        } @else {
                          <span style="color:var(--neutral-300);">—</span>
                        }
                      </td>
                      <td class="px-3 py-3 whitespace-nowrap" style="color:var(--neutral-600);">{{ row.taskCreatedAt || '—' }}</td>
                      <td class="px-3 py-3 whitespace-nowrap" style="color:var(--neutral-600);">{{ row.taskDueDate || '—' }}</td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="8" class="px-5 py-12 text-center text-sm" style="color:var(--neutral-400);">
                        No se encontraron registros con los filtros aplicados
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Paginator -->
            @if (data().totalPages > 1) {
              <div class="flex items-center justify-between px-5 py-3 border-t" style="border-color:var(--neutral-100);">
                <div class="flex items-center gap-3 text-sm" style="color:var(--neutral-600);">
                  <span>
                    Mostrando {{ data().page * data().size + 1 }}-{{ pageEnd() }} de {{ data().totalElements }}
                  </span>
                  <select [ngModel]="data().size" (ngModelChange)="onPageSizeChange($event)"
                          class="px-2 py-1 text-sm border rounded" style="border-color:var(--neutral-200);border-radius:var(--radius);">
                    <option [value]="25">25</option>
                    <option [value]="50">50</option>
                    <option [value]="100">100</option>
                  </select>
                </div>

                <div class="flex items-center gap-1">
                  <button (click)="goToPage(data().page - 1)" [disabled]="data().page === 0"
                          class="px-3 py-1.5 text-sm rounded-lg transition-all disabled:opacity-30 hover:bg-gray-100"
                          style="color:var(--neutral-600);border:1px solid var(--neutral-200);border-radius:var(--radius-lg);">
                    &laquo; Anterior
                  </button>
                  @for (p of pageNumbers(); track p) {
                    @if (p === -1) {
                      <span class="px-2" style="color:var(--neutral-400);">…</span>
                    } @else {
                      <button (click)="goToPage(p)"
                              class="px-3 py-1.5 text-sm font-medium rounded-lg transition-all"
                              [style]="p === data().page ? 'background:var(--brand-primary);color:white;border-radius:var(--radius-lg)' : 'color:var(--neutral-600);border:1px solid var(--neutral-200);border-radius:var(--radius-lg)'">
                        {{ p + 1 }}
                      </button>
                    }
                  }
                  <button (click)="goToPage(data().page + 1)" [disabled]="data().page >= data().totalPages - 1"
                          class="px-3 py-1.5 text-sm rounded-lg transition-all disabled:opacity-30 hover:bg-gray-100"
                          style="color:var(--neutral-600);border:1px solid var(--neutral-200);border-radius:var(--radius-lg);">
                    Siguiente &raquo;
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  providers: [DecimalPipe]
})
export class HoursTrackingReportComponent implements OnInit {
  private api = inject(ApiService);

  readonly projects = signal<Project[]>([]);
  readonly members = signal<ProjectMember[]>([]);
  readonly data = signal<HoursTrackingPageResponse>({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 });
  readonly loading = signal(false);
  readonly exporting = signal(false);

  readonly pageEnd = computed(() => {
    const end = (this.data().page + 1) * this.data().size;
    return end > this.data().totalElements ? this.data().totalElements : end;
  });

  readonly pageNumbers = computed(() => {
    const tp = this.data().totalPages;
    const cp = this.data().page;
    const pages: number[] = [];
    if (tp <= 9) {
      for (let i = 0; i < tp; i++) pages.push(i);
    } else {
      pages.push(0);
      if (cp > 3) pages.push(-1);
      for (let i = Math.max(1, cp - 2); i <= Math.min(tp - 2, cp + 2); i++) {
        pages.push(i);
      }
      if (cp < tp - 4) pages.push(-1);
      pages.push(tp - 1);
    }
    return pages;
  });

  filters: HoursTrackingFilter = {
    startDate: '',
    endDate: '',
    projectId: '',
    userId: '',
    page: 0,
    size: 50,
  };

  ngOnInit(): void {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 86400000);
    this.filters.startDate = start.toISOString().split('T')[0];
    this.filters.endDate = end.toISOString().split('T')[0];

    this.api.getProjects().subscribe(projects => {
      this.projects.set(projects);
    });

    this.applyFilters();
  }

  onProjectChange(): void {
    this.members.set([]);
    this.filters.userId = '';
    const pid = this.filters.projectId;
    if (pid) {
      this.api.getProjectMembers(pid).subscribe(m => this.members.set(m));
    }
  }

  applyFilters(): void {
    this.filters.page = 0;
    this.loading.set(true);
    this.api.getHoursTrackingReport(this.filters).subscribe({
      next: (resp) => {
        this.data.set(resp);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.data().totalPages) return;
    this.filters.page = page;
    this.loading.set(true);
    this.api.getHoursTrackingReport(this.filters).subscribe({
      next: (resp) => {
        this.data.set(resp);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  onPageSizeChange(size: number): void {
    this.filters.size = size;
    this.applyFilters();
  }

  exportExcel(): void {
    this.exporting.set(true);
    this.api.exportHoursTrackingExcel(this.filters).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'reporte-horas.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
        this.exporting.set(false);
      },
      error: () => {
        this.exporting.set(false);
      },
    });
  }

  formatDate(dt: string): string {
    if (!dt) return '—';
    try {
      const d = new Date(dt);
      return d.toLocaleDateString('es-CL', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
    } catch {
      return dt;
    }
  }

  formatHours(minutes: number): string {
    if (minutes == null) return '—';
    const h = minutes / 60;
    if (h < 1) return minutes + ' min';
    return h.toFixed(1) + ' h';
  }
}
