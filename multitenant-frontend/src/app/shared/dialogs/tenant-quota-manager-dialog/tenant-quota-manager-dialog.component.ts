import { Component, model, input, output, inject, signal, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { SliderModule } from 'primeng/slider';
import { ConsumptionService } from '../../../core/services/consumption.service';
import type { ConsumptionChannel, TenantConsumptionDetail, TenantQuota } from '../../../core/types/consumption.types';

interface EditableQuota {
  channel: ConsumptionChannel;
  limitPerMonth: number;
  alertThresholdPercent: number;
  isEnabled: boolean;
}

@Component({
  selector: 'app-tenant-quota-manager-dialog',
  standalone: true,
  imports: [FormsModule, InputNumberModule, ButtonModule, SliderModule],
  template: `
    @if (visible() && tenant(); as t) {
      <div class="modal-overlay" (click)="visible.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()" style="max-width:520px;">
          <div class="flex items-center justify-between px-6 py-4 border-b" style="border-color:var(--surface-card-border);">
            <div>
              <h2 class="text-base font-bold m-0" style="color:var(--neutral-700);">Gestionar Cuotas</h2>
              <span class="text-xs" style="color:var(--neutral-400);">{{ t.tenantName }}</span>
            </div>
            <button (click)="visible.set(false)" class="text-xl leading-none font-bold" style="background:transparent;border:none;color:var(--neutral-400);cursor:pointer;">&times;</button>
          </div>

          <div class="p-6 flex flex-col gap-5">
            @for (q of editableQuotas(); track q.channel) {
              <div class="flex flex-col gap-2 p-4 rounded-lg border" style="border-color:var(--surface-card-border);background:var(--surface-card);">
                <div class="flex items-center justify-between">
                  <span class="flex items-center gap-2 text-sm font-semibold" style="color:var(--neutral-700);">
                    <i [class]="consumptionService.getChannelIcon(q.channel)"></i>
                    {{ consumptionService.getChannelLabel(q.channel) }}
                  </span>
                  <label class="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" class="sr-only peer" [(ngModel)]="q.isEnabled" />
                    <div class="w-9 h-5 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"
                      [style.background]="q.isEnabled ? 'var(--brand-primary)' : 'var(--neutral-300)'">
                    </div>
                  </label>
                </div>

                @if (q.isEnabled) {
                  <div class="flex flex-col gap-3 pl-6">
                    <div class="flex flex-col gap-1">
                      <label class="text-xs font-medium" style="color:var(--neutral-500);">Límite mensual</label>
                      @if (q.channel === 'STORAGE_S3') {
                        <div class="flex items-center gap-2">
                          <p-inputNumber
                            [(ngModel)]="q.limitPerMonth"
                            [min]="1"
                            [max]="500"
                            [showButtons]="true"
                            suffix=" GB"
                            styleClass="w-full"
                          />
                        </div>
                      } @else {
                        <div class="flex items-center gap-2">
                          <p-inputNumber
                            [(ngModel)]="q.limitPerMonth"
                            [min]="100"
                            [max]="999999"
                            [step]="1000"
                            [useGrouping]="true"
                            styleClass="w-full"
                          />
                        </div>
                      }
                    </div>
                    <div class="flex flex-col gap-1">
                      <label class="text-xs font-medium" style="color:var(--neutral-500);">
        Umbral de alerta: {{ q.alertThresholdPercent }}%
                      </label>
                      <p-slider [(ngModel)]="q.alertThresholdPercent" [min]="50" [max]="100" [step]="5" styleClass="w-full" />
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <div class="flex items-center justify-end gap-2 px-6 py-4 border-t" style="border-color:var(--surface-card-border);">
            <button pButton label="Cancelar" severity="secondary" (click)="visible.set(false)"></button>
            <button pButton label="Guardar Cuotas" icon="pi pi-save" (click)="save()" [disabled]="saving()"></button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-overlay {
      position: fixed; inset: 0; z-index: 1000;
      background: rgba(0,0,0,0.4);
      display: flex; align-items: center; justify-content: center;
      padding: 1rem;
    }
    .modal-card {
      background: #fff; border-radius: 12px;
      width: 100%; box-shadow: 0 20px 60px rgba(0,0,0,0.15);
      animation: fadeIn 0.15s ease-out;
      max-height: 90vh; overflow-y: auto;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `],
})
export class TenantQuotaManagerDialogComponent {
  readonly visible = model(false);
  readonly tenant = input<TenantConsumptionDetail | null>(null);
  readonly onSave = output<TenantConsumptionDetail>();

  protected readonly consumptionService = inject(ConsumptionService);

  readonly saving = signal(false);
  readonly editableQuotas = signal<EditableQuota[]>([]);

  constructor() {
    effect((onCleanup) => {
      const t = this.tenant();
      const timer = setTimeout(() => {
        if (t) {
          this.editableQuotas.set(t.quotas.map(q => ({
            channel: q.channel,
            limitPerMonth: q.limitPerMonth,
            alertThresholdPercent: q.alertThresholdPercent,
            isEnabled: q.isEnabled,
          })));
        }
      });
      onCleanup(() => clearTimeout(timer));
    });
  }

  save(): void {
    const t = this.tenant();
    if (!t) return;
    this.saving.set(true);

    const updatedQuotas: TenantQuota[] = this.editableQuotas().map(q => ({
      channel: q.channel,
      limitPerMonth: q.limitPerMonth,
      alertThresholdPercent: q.alertThresholdPercent,
      isEnabled: q.isEnabled,
    }));

    const updated: TenantConsumptionDetail = {
      ...t,
      quotas: updatedQuotas,
    };

    this.onSave.emit(updated);
    this.saving.set(false);
  }
}
