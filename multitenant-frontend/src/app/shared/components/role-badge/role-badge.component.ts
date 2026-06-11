import { Component, input, computed } from '@angular/core';
import type { GlobalRole, ProjectRole } from '../../../core/types/domain.types';

const ROLE_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  SUPER_ADMIN: { label: 'Super Admin', bg: 'var(--brand-error-light)', color: 'var(--brand-error)' },
  ADMIN_EMPRESA: { label: 'Admin Empresa', bg: 'rgba(255,179,0,0.15)', color: 'var(--brand-warning)' },
  AGENTE: { label: 'Agente', bg: 'rgba(59,130,246,0.1)', color: '#3B82F6' },
  USUARIO_FINAL: { label: 'Usuario Final', bg: 'rgba(139,135,153,0.15)', color: 'var(--neutral-500)' },
  PM: { label: 'Project Manager', bg: 'var(--brand-success-light)', color: 'var(--brand-success)' },
  PO: { label: 'Product Owner', bg: 'rgba(59,130,246,0.1)', color: '#3B82F6' },
  DEVELOPER: { label: 'Developer', bg: 'rgba(245,158,11,0.15)', color: '#F59E0B' },
  VIEWER: { label: 'Viewer', bg: 'rgba(139,135,153,0.15)', color: 'var(--neutral-500)' },
};

@Component({
  selector: 'app-role-badge',
  standalone: true,
  template: `
    <span class="text-xs font-semibold px-2 py-0.5 rounded-full inline-flex items-center"
      [style.background]="config().bg" [style.color]="config().color">
      {{ config().label }}
    </span>
  `,
})
export class RoleBadgeComponent {
  readonly role = input.required<GlobalRole | ProjectRole>();

  readonly config = computed(() => ROLE_CONFIG[this.role()] ?? { label: this.role(), bg: 'rgba(139,135,153,0.15)', color: 'var(--neutral-500)' });
}
