import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError, takeUntil } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ChartModule } from 'primeng/chart';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ConsumptionService } from '../../../core/services/consumption.service';
import { AuthService } from '../../../core/services/auth.service';
import type { ConsumptionChannel, ConsumptionDashboardResponse, ConsumptionFilters, DateRangePreset, TenantConsumptionDetail } from '../../../core/types/consumption.types';
import { TenantDetailViewComponent } from './tenant-detail-view/tenant-detail-view.component';
import { TenantQuotaManagerDialogComponent } from '../../../shared/dialogs/tenant-quota-manager-dialog/tenant-quota-manager-dialog.component';

const PRESET_OPTIONS: { label: string; value: DateRangePreset }[] = [
  { label: 'Hoy', value: 'TODAY' },
  { label: 'Últimos 7 días', value: 'LAST_7_DAYS' },
  { label: 'Últimos 30 días', value: 'LAST_30_DAYS' },
  { label: 'Este mes', value: 'THIS_MONTH' },
  { label: 'Mes anterior', value: 'LAST_MONTH' },
  { label: 'Personalizado', value: 'CUSTOM' },
];

const CHANNEL_OPTIONS: { label: string; value: ConsumptionChannel }[] = [
  { label: 'Email', value: 'EMAIL' },
  { label: 'WhatsApp', value: 'WHATSAPP' },
  { label: 'Push', value: 'PUSH_NOTIFICATION' },
  { label: 'Storage S3', value: 'STORAGE_S3' },
];

@Component({
  selector: 'app-consumption-dashboard',
  standalone: true,
  imports: [
    FormsModule, DatePipe, DecimalPipe,
    ButtonModule, TagModule, ChartModule, ToastModule,
    PageHeaderComponent, TenantDetailViewComponent, TenantQuotaManagerDialogComponent,
  ],
  template: `
    <app-page-header title="Consumo & Cuotas" subtitle="Monitoreo de uso de plataforma por tenant" />
    <p-toast />

    <div class="p-6 flex flex-col gap-6">

      <!-- Filters -->
      <div class="flex items-center gap-3 flex-wrap">
        <select [(ngModel)]="filters().preset" (ngModelChange)="onFilterChange()"
          class="px-3 py-2 rounded-lg text-sm focus:outline-none"
          style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);">
          @for (opt of presetOptions; track opt.value) {
            <option [value]="opt.value">{{ opt.label }}</option>
          }
        </select>

        @if (isSuperAdmin()) {
          <select [(ngModel)]="filters().tenantId" (ngModelChange)="onFilterChange()"
            class="px-3 py-2 rounded-lg text-sm focus:outline-none"
            style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);min-width:180px;">
            <option [ngValue]="null">Todos los tenants</option>
            @for (opt of tenantOptions(); track opt.value) {
              <option [ngValue]="opt.value">{{ opt.label }}</option>
            }
          </select>
        }

        @if (filters().preset === 'CUSTOM') {
          <input type="date" [(ngModel)]="filters().customFrom" (ngModelChange)="onFilterChange()"
            class="px-3 py-2 rounded-lg text-sm focus:outline-none"
            style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);" />
          <input type="date" [(ngModel)]="filters().customTo" (ngModelChange)="onFilterChange()"
            class="px-3 py-2 rounded-lg text-sm focus:outline-none"
            style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);" />
        }

        <div class="flex items-center gap-2 flex-wrap">
          @for (ch of channelOptions; track ch.value) {
            <label class="flex items-center gap-1 text-sm cursor-pointer" style="color:var(--neutral-600);">
              <input type="checkbox" [checked]="filters().channels.includes(ch.value)"
                (change)="toggleChannel(ch.value)" class="w-3.5 h-3.5 rounded" style="accent-color:var(--brand-primary);" />
              {{ ch.label }}
            </label>
          }
        </div>

        <button (click)="exportCsv()"
          class="px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
          style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
          <span class="flex items-center gap-1.5">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Exportar CSV
          </span>
        </button>
      </div>

      @if (loading()) {
        <div class="rounded-xl p-6 border flex items-center gap-2" style="background:var(--surface-card);border-color:var(--surface-card-border);">
          <span class="text-sm" style="color:var(--neutral-500);">Cargando consumo…</span>
        </div>
      }

      @if (dashboard(); as db) {
        <!-- Metrics -->
        <div class="grid gap-4" style="grid-template-columns:repeat(4,1fr);">
          @for (m of metrics(); track m.label) {
            <div class="rounded-xl p-5 border flex flex-col gap-1" style="background:var(--surface-card);border-color:var(--surface-card-border);">
              <span class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">{{ m.label }}</span>
              <span class="text-3xl font-bold" style="color:var(--neutral-700);">{{ m.value }}</span>
              <span class="text-xs" style="color:var(--neutral-400);">{{ m.sub }}</span>
              @if (m.pct != null) {
                <div class="w-full h-1.5 rounded-full overflow-hidden mt-1" style="background:var(--surface-card-border);">
                  <div class="h-full rounded-full transition-all" [style.width.%]="m.pct"
                    [style.background]="m.pct >= 90 ? 'var(--brand-error)' : m.pct >= 75 ? 'var(--brand-warning)' : 'var(--brand-primary)'">
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Charts -->
        <div class="grid gap-4" style="grid-template-columns:2fr 1fr;">
          <div class="rounded-xl p-5 border" style="background:var(--surface-card);border-color:var(--surface-card-border);">
            <h4 class="text-sm font-bold m-0 mb-4" style="color:var(--neutral-700);">Consumo por Canal</h4>
            <div style="position:relative;height:280px;">
              <p-chart type="line" [data]="lineChartData()" [options]="lineChartOptions" style="height:100%;" />
            </div>
          </div>
          <div class="rounded-xl p-5 border" style="background:var(--surface-card);border-color:var(--surface-card-border);">
            <h4 class="text-sm font-bold m-0 mb-4" style="color:var(--neutral-700);">Distribución Storage</h4>
            <div style="position:relative;height:280px;display:flex;align-items:center;justify-content:center;">
              <p-chart type="doughnut" [data]="donutChartData()" [options]="donutChartOptions" style="max-height:240px;" />
            </div>
          </div>
        </div>

        <!-- Tenants Table -->
        <div class="rounded-xl border overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
          <div class="px-5 py-3 border-b flex items-center gap-3 flex-wrap" style="border-color:var(--surface-card-border);">
            <h4 class="text-sm font-bold m-0" style="color:var(--neutral-700);">Consumo por Tenant</h4>
            <p-tag value="EXCEEDED" severity="danger" />
            <p-tag value="WARNING" severity="warn" />
            <span class="text-xs" style="color:var(--neutral-400);">Alertas de cuota</span>
          </div>
          <table class="w-full text-sm">
            <thead>
              <tr style="background:var(--surface-card-border);">
                <th class="px-4 py-3 text-left font-semibold cursor-pointer select-none" style="color:var(--neutral-600);" (click)="toggleSort('tenantName')">
                  Tenant
                  @if (sortField() === 'tenantName') { <i class="pi" [class.pi-sort-up]="sortOrder() === 1" [class.pi-sort-down]="sortOrder() === -1"></i> }
                </th>
                <th class="px-4 py-3 text-left font-semibold cursor-pointer select-none" style="color:var(--neutral-600);" (click)="toggleSort('plan')">
                  Plan
                  @if (sortField() === 'plan') { <i class="pi" [class.pi-sort-up]="sortOrder() === 1" [class.pi-sort-down]="sortOrder() === -1"></i> }
                </th>
                <th class="px-4 py-3 text-right font-semibold cursor-pointer select-none" style="color:var(--neutral-600);" (click)="toggleSort('emailsSent')">
                  Emails
                  @if (sortField() === 'emailsSent') { <i class="pi" [class.pi-sort-up]="sortOrder() === 1" [class.pi-sort-down]="sortOrder() === -1"></i> }
                </th>
                <th class="px-4 py-3 text-right font-semibold cursor-pointer select-none" style="color:var(--neutral-600);" (click)="toggleSort('whatsappChats')">
                  WhatsApp
                  @if (sortField() === 'whatsappChats') { <i class="pi" [class.pi-sort-up]="sortOrder() === 1" [class.pi-sort-down]="sortOrder() === -1"></i> }
                </th>
                <th class="px-4 py-3 text-right font-semibold cursor-pointer select-none" style="color:var(--neutral-600);" (click)="toggleSort('pushNotifications')">
                  Push
                  @if (sortField() === 'pushNotifications') { <i class="pi" [class.pi-sort-up]="sortOrder() === 1" [class.pi-sort-down]="sortOrder() === -1"></i> }
                </th>
                <th class="px-4 py-3 text-right font-semibold cursor-pointer select-none" style="color:var(--neutral-600);" (click)="toggleSort('storageUsedPercent')">
                  Storage
                  @if (sortField() === 'storageUsedPercent') { <i class="pi" [class.pi-sort-up]="sortOrder() === 1" [class.pi-sort-down]="sortOrder() === -1"></i> }
                </th>
                <th class="px-4 py-3 text-center font-semibold" style="color:var(--neutral-600);">Estado</th>
                <th class="px-4 py-3 text-center font-semibold" style="color:var(--neutral-600);">Acción</th>
              </tr>
            </thead>
            <tbody>
              @for (t of sortedTenants(); track t.tenantId) {
                <tr class="border-t cursor-pointer transition-all hover:opacity-80"
                  [class.pulse-red]="t.quotaStatus === 'EXCEEDED'"
                  style="border-color:var(--surface-card-border);"
                  (click)="selectTenant(t)">
                  <td class="px-4 py-3 font-medium" style="color:var(--neutral-700);">{{ t.tenantName }}</td>
                  <td class="px-4 py-3">
                    <span class="text-xs font-semibold px-2 py-0.5 rounded-full"
                      [style.background]="t.plan === 'ENTERPRISE' ? 'var(--brand-primary-light)' : t.plan === 'PRO' ? 'rgba(245,158,11,0.15)' : 'var(--surface-card-border)'"
                      [style.color]="t.plan === 'ENTERPRISE' ? 'var(--brand-primary)' : t.plan === 'PRO' ? '#F59E0B' : 'var(--neutral-500)'">
                      {{ t.plan }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-right" style="color:var(--neutral-500);">{{ t.emailsSent | number }} / {{ t.emailsQuota | number }}</td>
                  <td class="px-4 py-3 text-right" style="color:var(--neutral-500);">{{ t.whatsappChats | number }} / {{ t.whatsappQuota | number }}</td>
                  <td class="px-4 py-3 text-right" style="color:var(--neutral-500);">{{ t.pushNotifications | number }} / {{ t.pushQuota | number }}</td>
                  <td class="px-4 py-3 text-right" style="color:var(--neutral-500);">
                    <div class="flex items-center gap-2 justify-end">
                      <span>{{ consumptionService.formatBytes(t.storageUsedBytes) }}</span>
                      <div class="w-16 h-1.5 rounded-full overflow-hidden" style="background:var(--surface-card-border);">
                        <div class="h-full rounded-full"
                          [style.width.%]="t.storageUsedPercent"
                          [style.background]="t.storageUsedPercent >= 100 ? 'var(--brand-error)' : t.storageUsedPercent >= 80 ? 'var(--brand-warning)' : 'var(--brand-primary)'">
                        </div>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-3 text-center">
                    <p-tag
                      [severity]="t.quotaStatus === 'EXCEEDED' ? 'danger' : t.quotaStatus === 'WARNING' ? 'warn' : 'success'"
                      [value]="t.quotaStatus === 'EXCEEDED' ? 'Excedido' : t.quotaStatus === 'WARNING' ? 'Advertencia' : 'OK'"
                    />
                  </td>
                  <td class="px-4 py-3 text-center">
                    <button (click)="$event.stopPropagation(); openQuotaManager(t)"
                      class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-90"
                      style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
                      Cuotas
                    </button>
                  </td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr style="background:var(--surface-card-border);">
                <td class="px-4 py-3 font-bold text-xs" style="color:var(--neutral-600);" colspan="2">TOTALES</td>
                <td class="px-4 py-3 text-right font-bold text-xs" style="color:var(--neutral-700);">{{ db.tenants.reduce((a,t) => a + t.emailsSent, 0) | number }}</td>
                <td class="px-4 py-3 text-right font-bold text-xs" style="color:var(--neutral-700);">{{ db.tenants.reduce((a,t) => a + t.whatsappChats, 0) | number }}</td>
                <td class="px-4 py-3 text-right font-bold text-xs" style="color:var(--neutral-700);">{{ db.tenants.reduce((a,t) => a + t.pushNotifications, 0) | number }}</td>
                <td class="px-4 py-3 text-right font-bold text-xs" style="color:var(--neutral-700);">{{ consumptionService.formatBytes(db.tenants.reduce((a,t) => a + t.storageUsedBytes, 0)) }}</td>
                <td class="px-4 py-3" colspan="2"></td>
              </tr>
            </tfoot>
          </table>
          @if (db.tenants.length === 0) {
            <div class="text-center py-8 text-sm" style="color:var(--neutral-400);">No se encontraron tenants</div>
          }
        </div>

        <div class="text-xs text-right" style="color:var(--neutral-400);">
          Última actualización: {{ db.generatedAt | date:'medium' }}
        </div>
      }
    </div>

    <app-tenant-detail-view
      [(visible)]="tenantDetailVisible"
      [tenant]="selectedTenant()"
      (onManageQuotas)="openQuotaManager($event)"
    />
    <app-tenant-quota-manager-dialog
      [(visible)]="quotaDialogVisible"
      [tenant]="selectedTenant()"
      (onSave)="onQuotaSaved($event)"
    />
  `,
  styles: [`
    .pulse-red { animation: pulseRed 1.5s ease-in-out infinite; }
    @keyframes pulseRed {
      0%, 100% { background-color: rgba(239,68,68,0.06); }
      50% { background-color: rgba(239,68,68,0.18); }
    }
    @media (max-width: 1024px) {
      .grid { grid-template-columns:repeat(2,1fr) !important; }
    }
    @media (max-width: 640px) {
      .grid { grid-template-columns:1fr !important; }
    }
  `],
})
export class ConsumptionDashboardComponent implements OnInit, OnDestroy {
  protected readonly consumptionService = inject(ConsumptionService);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);

  private readonly destroy$ = new Subject<void>();
  private readonly filterChanges$ = new Subject<void>();

  private readonly currentUser = this.authService.currentUser;

  readonly isSuperAdmin = computed(() => this.globalRole() === 'SUPER_ADMIN');
  readonly globalRole = computed(() => this.currentUser()?.globalRole ?? null);

  readonly loading = signal(false);
  readonly dashboard = signal<ConsumptionDashboardResponse | null>(null);
  readonly filters = signal<ConsumptionFilters>({
    preset: 'LAST_30_DAYS',
    channels: ['EMAIL', 'WHATSAPP', 'PUSH_NOTIFICATION', 'STORAGE_S3'],
    tenantId: null,
  });
  readonly sortField = signal<keyof TenantConsumptionDetail>('storageUsedPercent');
  readonly sortOrder = signal<-1 | 1>(-1);

  readonly tenantDetailVisible = signal(false);
  readonly quotaDialogVisible = signal(false);
  readonly selectedTenant = signal<TenantConsumptionDetail | null>(null);

  readonly presetOptions = PRESET_OPTIONS;
  readonly channelOptions = CHANNEL_OPTIONS;

  readonly metrics = computed(() => {
    const db = this.dashboard();
    if (!db) return [];
    return [
      {
        label: 'Total Emails',
        value: db.summary.totalEmails.toLocaleString(),
        sub: `${db.summary.activeTenantsCount} / ${db.summary.totalTenantsCount} tenants activos`,
        pct: null,
      },
      {
        label: 'Chats WhatsApp',
        value: db.summary.totalWhatsappChats.toLocaleString(),
        sub: 'últimos 30 días',
        pct: null,
      },
      {
        label: 'Notificaciones Push',
        value: db.summary.totalPushNotifications.toLocaleString(),
        sub: 'últimos 30 días',
        pct: null,
      },
      {
        label: 'Almacenamiento S3',
        value: this.consumptionService.formatBytes(db.summary.storageUsedBytes),
        sub: `${db.summary.storageUsedPercent}% de ${this.consumptionService.formatBytes(db.summary.storageTotalQuotaBytes)}`,
        pct: db.summary.storageUsedPercent,
      },
    ];
  });

  readonly tenantOptions = computed(() => {
    const db = this.dashboard();
    if (!db) return [];
    const seen = new Set<string>();
    return db.tenants
      .filter(t => { if (seen.has(t.tenantId)) return false; seen.add(t.tenantId); return true; })
      .map(t => ({ label: t.tenantName, value: t.tenantId }));
  });

  readonly sortedTenants = computed(() => {
    const db = this.dashboard();
    if (!db) return [];
    const list = [...db.tenants];
    const field = this.sortField();
    const order = this.sortOrder();
    list.sort((a, b) => {
      const av = a[field] as any;
      const bv = b[field] as any;
      if (typeof av === 'string' && typeof bv === 'string') return order * av.localeCompare(bv);
      return order * (av - bv);
    });
    return list;
  });

  readonly lineChartData = computed(() => {
    const db = this.dashboard();
    if (!db?.timeSeries?.length) return { labels: [], datasets: [] };
    const labels = db.timeSeries[0].dataPoints.map(p => {
      const d = new Date(p.date);
      return `${d.getDate()}/${d.getMonth() + 1}`;
    });
    const datasets = db.timeSeries.map(ts => ({
      label: this.consumptionService.getChannelLabel(ts.channel),
      data: ts.dataPoints.map(p => p.value),
      borderColor: this.consumptionService.getChannelColor(ts.channel),
      backgroundColor: this.consumptionService.getChannelColor(ts.channel) + '20',
      fill: false, tension: 0.3, pointRadius: 2, borderWidth: 2,
    }));
    return { labels, datasets };
  });

  readonly donutChartData = computed(() => {
    const db = this.dashboard();
    if (!db?.tenants?.length) return { labels: [], datasets: [] };
    const labels = db.tenants.map(t => t.tenantName);
    const data = db.tenants.map(t => Math.round(t.storageUsedBytes / (1024 * 1024)));
    const colors = ['#6366F1', '#25D366', '#F59E0B', '#3B82F6', '#EF4444'];
    return { labels, datasets: [{ data, backgroundColor: colors.slice(0, labels.length), hoverOffset: 4 }] };
  });

  readonly lineChartOptions: any = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12, font: { size: 11 } } } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 10 }, maxTicksLimit: 10 } },
      y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.06)' }, ticks: { font: { size: 10 }, callback: (v: any) => v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v } },
    },
  };

  readonly donutChartOptions: any = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12, font: { size: 11 } } } },
    cutout: '60%',
  };

  ngOnInit(): void {
    this.filterChanges$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(() => {
          this.loading.set(true);
          const filters = { ...this.filters() };
          if (!this.isSuperAdmin() && this.currentUser()?.tenantId) {
            filters.tenantId = this.currentUser()!.tenantId;
          }
          return this.consumptionService.getDashboard(filters).pipe(catchError(() => of(null)));
        }),
        takeUntil(this.destroy$),
      )
      .subscribe(result => {
        if (result) this.dashboard.set(result);
        this.loading.set(false);
      });
    this.loadDashboard();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadDashboard(): void { this.filterChanges$.next(); }
  onFilterChange(): void { this.loadDashboard(); }

  toggleChannel(channel: ConsumptionChannel): void {
    this.filters.update(f => {
      const channels = f.channels.includes(channel)
        ? f.channels.filter(c => c !== channel)
        : [...f.channels, channel];
      return { ...f, channels };
    });
    this.onFilterChange();
  }

  toggleSort(field: keyof TenantConsumptionDetail): void {
    if (this.sortField() === field) {
      this.sortOrder.update(o => (o === 1 ? -1 : 1) as -1 | 1);
    } else {
      this.sortField.set(field);
      this.sortOrder.set(1);
    }
  }

  selectTenant(tenant: TenantConsumptionDetail): void {
    this.selectedTenant.set(tenant);
    this.tenantDetailVisible.set(true);
  }

  openQuotaManager(tenant: TenantConsumptionDetail): void {
    this.selectedTenant.set(tenant);
    this.quotaDialogVisible.set(true);
  }

  onQuotaSaved(updated: TenantConsumptionDetail): void {
    this.messageService.add({
      severity: 'success', summary: 'Cuotas actualizadas',
      detail: `Cuotas de ${updated.tenantName} guardadas correctamente`, life: 3000,
    });
    this.quotaDialogVisible.set(false);
    this.loadDashboard();
  }

  exportCsv(): void {
    this.loading.set(true);
    this.consumptionService.exportReport(this.filters(), 'CSV').pipe(
      takeUntil(this.destroy$),
    ).subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `consumo-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      this.loading.set(false);
    });
  }
}
