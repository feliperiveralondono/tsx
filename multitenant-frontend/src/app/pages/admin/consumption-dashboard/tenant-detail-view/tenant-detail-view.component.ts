import { Component, model, input, output, inject, computed } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { ConsumptionService } from '../../../../core/services/consumption.service';
import type { TenantConsumptionDetail } from '../../../../core/types/consumption.types';

@Component({
  selector: 'app-tenant-detail-view',
  standalone: true,
  imports: [DatePipe, DecimalPipe, TagModule, ButtonModule],
  template: `
    @if (visible() && tenant(); as t) {
      <div class="overlay" (click)="visible.set(false)">
        <div class="panel" (click)="$event.stopPropagation()">
          <div class="panel-header">
            <div>
              <h2 class="text-lg font-bold m-0" style="color:var(--neutral-700);">{{ t.tenantName }}</h2>
              <span class="text-xs" style="color:var(--neutral-400);">ID: {{ t.tenantId }}</span>
            </div>
            <button (click)="visible.set(false)" class="close-btn">&times;</button>
          </div>

          <div class="panel-body">
            <!-- Plan & Status -->
            <div class="flex items-center gap-3 mb-4">
              <span class="text-xs font-semibold px-2 py-0.5 rounded-full"
                [style.background]="t.plan === 'ENTERPRISE' ? 'var(--brand-primary-light)' : t.plan === 'PRO' ? 'rgba(245,158,11,0.15)' : 'var(--surface-card-border)'"
                [style.color]="t.plan === 'ENTERPRISE' ? 'var(--brand-primary)' : t.plan === 'PRO' ? '#F59E0B' : 'var(--neutral-500)'">
                {{ t.plan }}
              </span>
              <p-tag [value]="t.isActive ? 'Activo' : 'Inactivo'" [severity]="t.isActive ? 'success' : 'danger'" />
              <p-tag [value]="t.quotaStatus === 'EXCEEDED' ? 'Excedido' : t.quotaStatus === 'WARNING' ? 'Advertencia' : 'OK'"
                [severity]="t.quotaStatus === 'EXCEEDED' ? 'danger' : t.quotaStatus === 'WARNING' ? 'warn' : 'success'" />
            </div>

            <!-- Consumption per channel -->
            <h4 class="text-sm font-bold m-0 mb-3" style="color:var(--neutral-700);">Consumo por Canal</h4>
            <div class="flex flex-col gap-3">
              @for (q of t.quotas; track q.channel) {
                @let pct = consumptionService.getQuotaPercent(getUsed(t, q.channel), q.limitPerMonth);
                @let isExceeded = pct >= 100;
                <div class="flex flex-col gap-1">
                  <div class="flex items-center justify-between text-sm">
                    <span class="flex items-center gap-2" style="color:var(--neutral-600);">
                      <i [class]="consumptionService.getChannelIcon(q.channel)" style="font-size:0.875rem;"></i>
                      {{ consumptionService.getChannelLabel(q.channel) }}
                    </span>
                    <span class="font-semibold" [style.color]="isExceeded ? 'var(--brand-error)' : 'var(--neutral-700)'">
                      {{ getUsedFormatted(t, q.channel) }} / {{ getLimitFormatted(q) }}
                    </span>
                  </div>
                  <div class="w-full h-2 rounded-full overflow-hidden" style="background:var(--surface-card-border);">
                    <div class="h-full rounded-full transition-all"
                      [style.width.%]="Math.min(pct, 100)"
                      [style.background]="isExceeded ? 'var(--brand-error)' : pct >= 80 ? 'var(--brand-warning)' : 'var(--brand-primary)'">
                    </div>
                  </div>
                  @if (isExceeded) {
                    <span class="text-xs font-semibold" style="color:var(--brand-error);">Excedido en {{ (pct - 100).toFixed(0) }}%</span>
                  } @else if (pct >= 80) {
                    <span class="text-xs" style="color:var(--brand-warning);">Próximo al límite ({{ pct }}%)</span>
                  }
                </div>
              }
            </div>

            <!-- Last Activity -->
            <div class="mt-4 pt-4 border-t" style="border-color:var(--surface-card-border);">
              <div class="flex justify-between text-sm">
                <span style="color:var(--neutral-500);">Última actividad:</span>
                <span style="color:var(--neutral-700);">{{ t.lastActivityAt | date:'medium' }}</span>
              </div>
            </div>
          </div>

          <div class="panel-footer">
            <button pButton label="Gestionar Cuotas" icon="pi pi-sliders-v" class="w-full"
              (click)="onManageQuotas.emit(t)"></button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .overlay {
      position: fixed; inset: 0; z-index: 900;
      background: rgba(0,0,0,0.25);
      display: flex; justify-content: flex-end;
    }
    .panel {
      width: 420px; max-width: 100vw;
      background: #fff; height: 100%;
      display: flex; flex-direction: column;
      box-shadow: -8px 0 24px rgba(0,0,0,0.1);
      animation: slideIn 0.2s ease-out;
    }
    @keyframes slideIn {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
    .panel-header {
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--surface-card-border);
      display: flex; align-items: flex-start; justify-content: space-between;
    }
    .close-btn {
      background: none; border: none; font-size: 1.5rem;
      color: var(--neutral-400); cursor: pointer; line-height: 1;
      padding: 0.25rem;
    }
    .close-btn:hover { color: var(--neutral-600); }
    .panel-body {
      flex: 1; overflow-y: auto;
      padding: 1.5rem;
    }
    .panel-footer {
      padding: 1rem 1.5rem;
      border-top: 1px solid var(--surface-card-border);
    }
  `],
})
export class TenantDetailViewComponent {
  readonly visible = model(false);
  readonly tenant = input<TenantConsumptionDetail | null>(null);
  readonly onManageQuotas = output<TenantConsumptionDetail>();

  protected readonly consumptionService = inject(ConsumptionService);
  protected readonly Math = Math;

  getUsed(t: TenantConsumptionDetail, channel: string): number {
    switch (channel) {
      case 'EMAIL': return t.emailsSent;
      case 'WHATSAPP': return t.whatsappChats;
      case 'PUSH_NOTIFICATION': return t.pushNotifications;
      case 'STORAGE_S3': return Math.round(t.storageUsedBytes / (1024 * 1024));
      default: return 0;
    }
  }

  getUsedFormatted(t: TenantConsumptionDetail, channel: string): string {
    switch (channel) {
      case 'EMAIL': return t.emailsSent.toLocaleString();
      case 'WHATSAPP': return t.whatsappChats.toLocaleString();
      case 'PUSH_NOTIFICATION': return t.pushNotifications.toLocaleString();
      case 'STORAGE_S3': return this.consumptionService.formatBytes(t.storageUsedBytes);
      default: return '0';
    }
  }

  getLimitFormatted(q: { channel: string; limitPerMonth: number }): string {
    if (q.channel === 'STORAGE_S3') {
      return `${q.limitPerMonth} GB`;
    }
    return q.limitPerMonth.toLocaleString();
  }
}
