import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SlaService, SlaPolicy } from '../../services/sla.service';
import { ToastService } from '../../services/toast.service';
import { ToastComponent } from '../toast/toast.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-sla-defaults',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastComponent, ConfirmDialogComponent],
  template: `
    <div class="min-h-screen p-6" style="background:var(--neutral-50);">
      <div class="max-w-5xl mx-auto">
        <h1 class="text-2xl font-bold mb-6" style="color:var(--neutral-700);">Configuraci&oacute;n Global de SLA</h1>

        <div class="bg-white shadow-sm overflow-hidden mb-6" style="border-radius:var(--radius-lg);">
          <div style="background:var(--brand-primary-light);padding:14px 20px;">
            <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">Valores por Defecto &mdash; Todas las empresas heredan estos tiempos</h3>
          </div>
          <div class="overflow-x-auto p-5">
            <table class="w-full text-sm">
              <thead>
                <tr style="background:var(--brand-primary-light);">
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Prioridad</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Respuesta (min)</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Resoluci&oacute;n (min)</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Respuesta objetivo</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Resoluci&oacute;n objetivo</th>
                  <th class="text-right px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Acci&oacute;n</th>
                </tr>
              </thead>
              <tbody class="divide-y" style="border-color:var(--neutral-100);">
                @for (p of service.defaults(); track p.priority) {
                <tr>
                  <td class="px-4 py-3 font-semibold" style="color:var(--neutral-700);">
                    <span class="text-xs font-semibold px-2 py-1 rounded" style="border-radius:6px;"
                          [style.background]="priorityBg(p.priority)" [style.color]="priorityColor(p.priority)">
                      {{ p.priority }}
                    </span>
                  </td>
                  <td class="px-4 py-3">
                    <input type="number" [(ngModel)]="p.responseTimeMinutes"
                           class="w-20 px-2 py-1.5 border rounded text-sm" style="border-color:var(--neutral-200);border-radius:var(--radius-md);">
                  </td>
                  <td class="px-4 py-3">
                    <input type="number" [(ngModel)]="p.resolutionTimeMinutes"
                           class="w-20 px-2 py-1.5 border rounded text-sm" style="border-color:var(--neutral-200);border-radius:var(--radius-md);">
                  </td>
                  <td class="px-4 py-3 text-sm" style="color:var(--neutral-600);">{{ formatDuration(p.responseTimeMinutes) }}</td>
                  <td class="px-4 py-3 text-sm" style="color:var(--neutral-600);">{{ formatDuration(p.resolutionTimeMinutes) }}</td>
                  <td class="px-4 py-3 text-right">
                    <button (click)="confirmAndSave(p)"
                            class="text-xs font-semibold px-3 py-1.5 text-white rounded-lg transition-all hover:opacity-90"
                            style="background:var(--brand-primary);border-radius:var(--radius-md);">
                      Guardar
                    </button>
                  </td>
                </tr>
                } @empty {
                <tr>
                  <td colspan="6" class="px-4 py-10 text-center text-sm" style="color:var(--neutral-400);">Sin configuraci&oacute;n predeterminada</td>
                </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="p-5 bg-white shadow-sm" style="border-radius:var(--radius-lg);">
          <p class="text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--neutral-500);">Nota</p>
          <p class="text-sm" style="color:var(--neutral-600);">
            Los valores globales se aplican a todas las empresas nuevas al momento de crearse.
            Cada administrador de empresa puede personalizar sus propios tiempos desde la secci&oacute;n <strong>SLA</strong> de su panel.
          </p>
        </div>
      </div>
    </div>

    <app-toast/>
    <app-confirm-dialog/>
  `
})
export class SlaDefaultsComponent implements OnInit {
  service = inject(SlaService);
  private toastSvc = inject(ToastService);
  private confirmDialog = viewChild(ConfirmDialogComponent);

  saving = signal(false);

  ngOnInit(): void {
    this.service.fetchDefaults().subscribe({
      error: (err) => this.toastSvc.show(err.error?.message || 'Error al cargar configuración global de SLA. Verifique la conexión con la base de datos.', 'error')
    });
  }

  async confirmAndSave(p: SlaPolicy): Promise<void> {
    const confirmed = await this.confirmDialog()!.show({
      title: 'Guardar valor global',
      message: `¿Guardar cambios en la configuración global ${p.priority}?`,
      confirmText: 'Guardar',
      cancelText: 'Cancelar'
    });
    if (!confirmed) return;

    this.saving.set(true);
    this.service.saveDefault(p).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastSvc.show(`Configuración global ${p.priority} guardada exitosamente`, 'success');
      },
      error: err => {
        this.saving.set(false);
        this.toastSvc.show(err.error?.message || 'Error al guardar la configuración global', 'error');
      }
    });
  }

  formatDuration(minutes: number): string {
    if (minutes < 60) return minutes + ' min';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? h + 'h ' + m + 'm' : h + ' horas';
  }

  priorityBg(p: string): string {
    const m: Record<string, string> = { CRITICAL: 'var(--brand-error-light)', HIGH: 'var(--brand-warning)', MEDIUM: 'var(--brand-success-light)', LOW: 'var(--neutral-50)' };
    return m[p] || 'var(--neutral-50)';
  }
  priorityColor(p: string): string {
    const m: Record<string, string> = { CRITICAL: 'var(--brand-error)', HIGH: 'var(--brand-warning)', MEDIUM: 'var(--brand-success)', LOW: 'var(--neutral-600)' };
    return m[p] || 'var(--neutral-600)';
  }
}
