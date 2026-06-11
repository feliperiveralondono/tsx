import { Component, input, computed } from '@angular/core';
import type { TaskStatus, SprintStatus, ProjectStatus } from '../../../core/types/domain.types';

type AnyStatus = TaskStatus | SprintStatus | ProjectStatus;

const STATUS_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  BACKLOG: { label: 'Pendiente', bg: 'rgba(59,130,246,0.1)', color: '#3B82F6' },
  TODO: { label: 'Por hacer', bg: 'rgba(59,130,246,0.1)', color: '#3B82F6' },
  IN_PROGRESS: { label: 'En progreso', bg: 'rgba(245,158,11,0.15)', color: '#F59E0B' },
  QA: { label: 'QA', bg: 'rgba(139,92,246,0.1)', color: '#8B5CF6' },
  DONE: { label: 'Completado', bg: 'var(--brand-success-light)', color: 'var(--brand-success)' },
  CANCELLED: { label: 'Cancelado', bg: 'rgba(139,135,153,0.15)', color: 'var(--neutral-500)' },
  PLANNING: { label: 'Planificado', bg: 'rgba(59,130,246,0.1)', color: '#3B82F6' },
  ACTIVE: { label: 'Activo', bg: 'var(--brand-success-light)', color: 'var(--brand-success)' },
  COMPLETED: { label: 'Completado', bg: 'rgba(139,135,153,0.15)', color: 'var(--neutral-500)' },
  ON_HOLD: { label: 'En espera', bg: 'rgba(245,158,11,0.15)', color: '#F59E0B' },
  ARCHIVED: { label: 'Archivado', bg: 'rgba(139,135,153,0.15)', color: 'var(--neutral-500)' },
};

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="text-xs font-semibold px-2 py-0.5 rounded-full inline-flex items-center"
      [style.background]="config().bg" [style.color]="config().color">
      {{ config().label }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<AnyStatus>();

  readonly config = computed(() => STATUS_CONFIG[this.status()] ?? { label: this.status(), bg: 'rgba(139,135,153,0.15)', color: 'var(--neutral-500)' });
}
