import { Component, input, computed } from '@angular/core';
import type { Priority } from '../../../core/types/domain.types';

const PRIORITY_CONFIG: Record<Priority, { label: string; bg: string; color: string }> = {
  LOW: { label: 'Baja', bg: 'rgba(139,135,153,0.12)', color: 'var(--neutral-500)' },
  MEDIUM: { label: 'Media', bg: 'rgba(255,179,0,0.15)', color: 'var(--brand-warning)' },
  HIGH: { label: 'Alta', bg: 'rgba(255,109,0,0.15)', color: '#FF6D00' },
  CRITICAL: { label: 'Crítica', bg: 'var(--brand-error-light)', color: 'var(--brand-error)' },
};

@Component({
  selector: 'app-priority-badge',
  standalone: true,
  template: `
    <span class="text-xs font-semibold px-2 py-0.5 rounded-full inline-flex items-center"
      [style.background]="config().bg" [style.color]="config().color">
      {{ config().label }}
    </span>
  `,
})
export class PriorityBadgeComponent {
  readonly priority = input.required<Priority>();

  readonly config = computed(() => PRIORITY_CONFIG[this.priority()] ?? { label: this.priority(), bg: 'rgba(139,135,153,0.15)', color: 'var(--neutral-500)' });
}
