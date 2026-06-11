import { Component, input } from '@angular/core';

@Component({
  selector: 'app-metric-card',
  standalone: true,
  template: `
    <div class="rounded-xl p-4 border" style="background:var(--surface-card);border-color:var(--surface-card-border);">
      <div class="flex items-center gap-2 mb-1">
        <i [class]="'pi ' + icon()" style="font-size: 1.25rem; color: var(--brand-primary);"></i>
        <span class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">{{ title() }}</span>
      </div>
      <div class="text-2xl font-bold" style="color:var(--neutral-700);">{{ value() }}</div>
      @if (trend(); as t) {
        <span class="text-xs font-semibold px-1.5 py-0.5 rounded-full mt-1 inline-flex items-center"
          [style.background]="t === 'up' ? 'var(--brand-success-light)' : 'var(--brand-error-light)'"
          [style.color]="t === 'up' ? 'var(--brand-success)' : 'var(--brand-error)'">
          {{ t === 'up' ? '↑' : '↓' }}
        </span>
      }
    </div>
  `,
})
export class MetricCardComponent {
  readonly title = input.required<string>();
  readonly value = input.required<string>();
  readonly icon = input('pi-chart-bar');
  readonly trend = input<'up' | 'down' | null>(null);
}
