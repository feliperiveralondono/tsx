import { Component, effect, inject } from '@angular/core';
import { ProvisioningService } from '../../services/provisioning.service';

@Component({
  selector: 'app-provisioning-progress',
  standalone: true,
  template: `
    @if (provisioning.currentStatus(); as status) {
    <div class="fixed bottom-6 right-6 w-96 bg-white rounded-xl shadow-2xl border p-5 z-50 transition-all duration-300" style="border-color:var(--neutral-100);">
      <div class="flex items-start justify-between mb-3">
        <div>
          <p class="text-sm font-semibold" style="color:var(--neutral-700);">Provisionando {{ status.tenantId }}</p>
          <p class="text-xs mt-0.5" style="color:var(--neutral-500);">{{ status.step }}</p>
        </div>
        @if (status.percentage >= 100) {
        <button (click)="provisioning.disconnect()"
                class="transition-colors" style="color:var(--neutral-400);">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
        }
      </div>

      <!-- Progress bar -->
      <div class="w-full rounded-full h-2.5 mb-3 overflow-hidden" style="background:var(--surface-page);">
        <div class="h-full rounded-full transition-all duration-500 ease-out"
             [style]="barColorStyle(status.percentage)"
             [style.width.%]="status.percentage">
         </div>
      </div>

      <div class="flex items-center justify-between">
        <p class="text-xs" style="color:var(--neutral-500);">{{ status.message }}</p>
        <p class="text-xs font-semibold" style="color:var(--neutral-600);">{{ status.percentage }}%</p>
      </div>

      @if (status.percentage >= 100) {
      <div class="mt-3 pt-3 border-t" style="border-color:var(--neutral-50);">
        <p class="text-xs font-medium" style="color:var(--brand-success);">✓ Provisionamiento completado</p>
      </div>
      }
    </div>
    }
  `
})
export class ProvisioningProgressComponent {
  provisioning = inject(ProvisioningService);

  barColorStyle(percentage: number): Record<string, string> {
    if (percentage >= 100) return { background: 'var(--brand-success)' };
    if (percentage >= 60) return { background: 'var(--brand-primary)' };
    if (percentage >= 30) return { background: 'var(--brand-primary)' };
    return { background: 'var(--brand-warning)' };
  }
}
