import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ProjectCardComponent } from '../../../shared/components/project-card/project-card.component';
import { RoleBadgeComponent } from '../../../shared/components/role-badge/role-badge.component';
import { MOCK_USERS_LIST } from '../../../core/mocks/mock-users';
import { MOCK_PROJECTS, MOCK_MEMBERS, filterByTenant } from '../../../core/mocks/mock-data';
import type { AuthUser } from '../../../core/types/domain.types';
import type { Project } from '../../../core/types/domain.types';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-empresa-view',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent, ProjectCardComponent, RoleBadgeComponent],
  template: `
    <app-page-header title="Panel de Administración" subtitle="Gestión del tenant" />

    <div class="p-6">
      <div class="flex gap-0 border-b mb-4" style="border-color:var(--surface-card-border);">
        <button (click)="activeTab.set('0')"
          class="px-4 py-2.5 text-sm font-semibold transition-all"
          [style.color]="activeTab() === '0' ? 'var(--brand-primary)' : 'var(--neutral-500)'"
          [style.border-bottom]="activeTab() === '0' ? '2px solid var(--brand-primary)' : '2px solid transparent'"
          style="background:none;border:none;cursor:pointer;">Equipo</button>
        <button (click)="activeTab.set('1')"
          class="px-4 py-2.5 text-sm font-semibold transition-all"
          [style.color]="activeTab() === '1' ? 'var(--brand-primary)' : 'var(--neutral-500)'"
          [style.border-bottom]="activeTab() === '1' ? '2px solid var(--brand-primary)' : '2px solid transparent'"
          style="background:none;border:none;cursor:pointer;">Proyectos</button>
      </div>

      @if (activeTab() === '0') {
        <div class="flex flex-col gap-4">
          <input [(ngModel)]="searchTerm"
            class="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
            style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);"
            placeholder="Buscar usuario…" />

          <div class="rounded-xl border overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
            <table class="w-full text-sm">
              <thead>
                <tr style="background:var(--surface-card-border);">
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);"></th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Nombre</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Email</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Rol Global</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Proyectos Asignados</th>
                  <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (u of filteredUsers(); track u.userId) {
                  <tr class="border-t" style="border-color:var(--surface-card-border);">
                    <td class="px-4 py-3">
                      <span class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style="background:var(--brand-primary-light);color:var(--brand-primary);">{{ u.fullName[0] }}</span>
                    </td>
                    <td class="px-4 py-3 font-medium" style="color:var(--neutral-700);">{{ u.fullName }}</td>
                    <td class="px-4 py-3" style="color:var(--neutral-500);">{{ u.email }}</td>
                    <td class="px-4 py-3"><app-role-badge [role]="u.globalRole" /></td>
                    <td class="px-4 py-3" style="color:var(--neutral-500);">{{ getProjectCount(u.userId) }}</td>
                    <td class="px-4 py-3">
                      <div class="flex gap-2">
                        <button
                          class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-80"
                          style="background:transparent;color:var(--neutral-500);border:1px solid var(--surface-card-border);cursor:pointer;">
                          Gestionar Roles
                        </button>
                        <button
                          class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-80"
                          style="background:var(--brand-error-light);color:var(--brand-error);border:1px solid var(--brand-error);cursor:pointer;">
                          Desactivar
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      @if (activeTab() === '1') {
        <div class="flex flex-col gap-4">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-bold m-0" style="color:var(--neutral-700);">Proyectos del Tenant</h3>
            <button routerLink="/admin/scrum/projects/new"
              class="px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
              style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
              <span class="flex items-center gap-1.5">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                </svg>
                Crear Proyecto
              </span>
            </button>
          </div>
          <div class="grid gap-4" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr));">
            @for (p of projects(); track p.id) {
              <app-project-card [project]="p" />
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminEmpresaViewComponent {
  readonly activeTab = signal('0');
  readonly searchTerm = signal('');

  private readonly auth = inject(AuthService);

  private readonly currentTenantId = computed(() => this.auth.currentUser()?.tenantId ?? '');

  readonly users = computed(() => {
    const tid = this.currentTenantId();
    return MOCK_USERS_LIST.filter(u => u.tenantId === tid && u.globalRole !== 'SUPER_ADMIN');
  });
  readonly projects = computed(() => filterByTenant(MOCK_PROJECTS, this.currentTenantId()));

  readonly filteredUsers = () => {
    const term = this.searchTerm().toLowerCase();
    if (!term) return this.users();
    return this.users().filter(u =>
      u.fullName.toLowerCase().includes(term) || u.email.toLowerCase().includes(term),
    );
  };

  getProjectCount(userId: string): number {
    const tid = this.currentTenantId();
    return filterByTenant(MOCK_MEMBERS, tid).filter(m => m.userId === userId).length;
  }
}
