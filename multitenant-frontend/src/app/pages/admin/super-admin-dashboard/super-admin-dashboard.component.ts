import { Component, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { PlatformService } from '../../../services/platform.service';
import { MOCK_PROJECTS, MOCK_TASKS } from '../../../core/mocks/mock-data';

interface TenantRow {
  id: string;
  name: string;
  plan: string;
  projectModuleEnabled: boolean;
  helpDeskEnabled: boolean;
  totalUsers: number;
  activeProjects: number;
}

@Component({
  selector: 'app-super-admin-dashboard',
  standalone: true,
  imports: [DatePipe, FormsModule, PageHeaderComponent],
  template: `
    <app-page-header title="Panel SuperAdmin" subtitle="TSX Platform" />

    <div class="p-6 flex flex-col gap-6">
      <!-- Metrics -->
      <div class="grid gap-4" style="grid-template-columns:repeat(3,1fr);">
        @for (metric of metrics; track metric.label) {
          <div class="rounded-xl p-5 border" style="background:var(--surface-card);border-color:var(--surface-card-border);">
            <p class="text-xs font-semibold uppercase tracking-wider m-0 mb-1" style="color:var(--neutral-500);">{{ metric.label }}</p>
            <span class="text-3xl font-bold" style="color:var(--neutral-700);">{{ metric.value }}</span>
          </div>
        }
      </div>

      <!-- Logo de la plataforma -->
      <div class="rounded-xl border overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
        <div class="px-5 py-4 border-b" style="border-color:var(--surface-card-border);">
          <h3 class="text-sm font-bold m-0" style="color:var(--neutral-700);">Logo de la Plataforma</h3>
        </div>
        <div class="p-5 flex flex-wrap items-end gap-6">
          <!-- Logo principal -->
          <div class="flex flex-col gap-2">
            <span class="text-xs font-semibold" style="color:var(--neutral-500);">Logo principal</span>
            <div class="w-48 h-32 rounded-lg border flex items-center justify-center overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
              @if (platformLogoUrl(); as url) {
                <img [src]="url" alt="Logo TSX" class="max-w-full max-h-full object-contain p-2">
              } @else {
                <span class="text-xs" style="color:var(--neutral-400);">Sin logo</span>
              }
            </div>
            <label class="px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all hover:opacity-90 inline-flex items-center gap-1.5 self-start" style="background:var(--brand-primary);color:white;border:none;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              Subir logo
              <input type="file" accept="image/png,image/jpeg" class="hidden" (change)="onUploadLogo($event)">
            </label>
            @if (uploadingLogo()) {
              <span class="text-xs" style="color:var(--neutral-400);">Subiendo...</span>
            }
          </div>
          <!-- Icono (favicon) -->
          <div class="flex flex-col gap-2">
            <span class="text-xs font-semibold" style="color:var(--neutral-500);">Icono (favicon)</span>
            <div class="w-16 h-16 rounded-lg border flex items-center justify-center overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
              @if (platformIconUrl(); as url) {
                <img [src]="url" alt="Icono TSX" class="max-w-full max-h-full object-contain p-1">
              } @else {
                <span class="text-xs" style="color:var(--neutral-400);">-</span>
              }
            </div>
            <label class="px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all hover:opacity-90 inline-flex items-center gap-1.5 self-start" style="background:var(--brand-primary);color:white;border:none;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              Subir icono
              <input type="file" accept="image/png,image/jpeg" class="hidden" (change)="onUploadIcon($event)">
            </label>
            @if (uploadingIcon()) {
              <span class="text-xs" style="color:var(--neutral-400);">Subiendo...</span>
            }
          </div>
        </div>
      </div>

      <!-- Tenants table -->
      <div class="rounded-xl border overflow-hidden" style="background:var(--surface-card);border-color:var(--surface-card-border);">
        <table class="w-full text-sm">
          <thead>
            <tr style="background:var(--surface-card-border);">
              <th class="px-4 py-3 text-left font-semibold cursor-pointer" style="color:var(--neutral-600);" (click)="sortField = 'name'; sortOrder = sortOrder === 1 ? -1 : 1">Empresa</th>
              <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Plan</th>
              <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Módulo Proyectos</th>
              <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Módulo HelpDesk</th>
              <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Total Usuarios</th>
              <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Proyectos Activos</th>
              <th class="px-4 py-3 text-left font-semibold" style="color:var(--neutral-600);">Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (t of sortedTenants(); track t.id) {
              <tr class="border-t" style="border-color:var(--surface-card-border);">
                <td class="px-4 py-3 font-medium" style="color:var(--neutral-700);">{{ t.name }}</td>
                <td class="px-4 py-3">
                  <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:var(--brand-primary-light);color:var(--brand-primary);">{{ t.plan }}</span>
                </td>
                <td class="px-4 py-3">
                  <label class="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" class="sr-only peer" [(ngModel)]="t.projectModuleEnabled" (change)="toggleProjectModule(t)" />
                    <div class="w-9 h-5 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"
                      [style.background]="t.projectModuleEnabled ? 'var(--brand-primary)' : 'var(--neutral-300)'">
                    </div>
                  </label>
                </td>
                <td class="px-4 py-3">
                  <label class="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" class="sr-only peer" [(ngModel)]="t.helpDeskEnabled" disabled />
                    <div class="w-9 h-5 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"
                      [style.background]="t.helpDeskEnabled ? 'var(--brand-primary)' : 'var(--neutral-300)'">
                    </div>
                  </label>
                </td>
                <td class="px-4 py-3" style="color:var(--neutral-500);">{{ t.totalUsers }}</td>
                <td class="px-4 py-3" style="color:var(--neutral-500);">{{ t.activeProjects }}</td>
                <td class="px-4 py-3">
                  <button
                    class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-90"
                    style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
                    Gestionar
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Recent activity -->
      <div>
        <h3 class="text-base font-bold m-0 mb-4" style="color:var(--neutral-700);">Actividad Reciente</h3>
        <div class="flex flex-col gap-3">
          @for (e of activity(); track e.text) {
            <div class="flex items-center gap-2 text-sm" style="color:var(--neutral-600);">
              <span>{{ e.text }}</span>
              <span class="text-xs ml-auto" style="color:var(--neutral-400);">{{ e.time }}</span>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class SuperAdminDashboardComponent {
  private platform = inject(PlatformService);

  readonly platformLogoUrl = this.platform.platformLogoUrl;
  readonly platformIconUrl = this.platform.platformIconUrl;
  readonly uploadingLogo = signal(false);
  readonly uploadingIcon = signal(false);

  readonly metrics = [
    { label: 'Tenants Activos', value: 3 },
    { label: 'Proyectos (todos los tenants)', value: MOCK_PROJECTS.length },
    { label: 'Tareas Creadas Hoy', value: MOCK_TASKS.filter(t => t.createdAt.startsWith(new Date().toISOString().slice(0, 10))).length },
  ];

  readonly tenants = signal<TenantRow[]>([
    { id: 'tenant-tsx', name: 'TSX Technologies', plan: 'Enterprise', projectModuleEnabled: true, helpDeskEnabled: true, totalUsers: 45, activeProjects: 3 },
    { id: 'tenant-softlond', name: 'Softlond', plan: 'Business', projectModuleEnabled: true, helpDeskEnabled: true, totalUsers: 12, activeProjects: 1 },
    { id: 'tenant-thurni', name: 'Thurni', plan: 'Starter', projectModuleEnabled: true, helpDeskEnabled: false, totalUsers: 3, activeProjects: 0 },
  ]);

  sortField = 'name';
  sortOrder = 1;

  readonly sortedTenants = () => {
    const list = [...this.tenants()];
    list.sort((a: any, b: any) => {
      const av = a[this.sortField];
      const bv = b[this.sortField];
      if (typeof av === 'string') {
        return this.sortOrder * av.localeCompare(bv);
      }
      return this.sortOrder * (av - bv);
    });
    return list;
  };

  readonly activity = signal([
    { text: 'Nuevo tenant registrado: DataCore', time: 'hace 2h' },
    { text: 'Portal Cliente — Sprint 1 activado', time: 'hace 5h' },
    { text: 'TSX Technologies — módulo Proyectos activado', time: 'ayer' },
    { text: 'Usuario masivo: 12 agentes agregados', time: 'ayer' },
    { text: 'App Móvil Ventas — proyecto creado', time: 'hace 2d' },
  ]);

  onUploadLogo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    this.uploadingLogo.set(true);
    this.platform.uploadLogo(file).subscribe({
      next: () => {
        this.uploadingLogo.set(false);
        input.value = '';
      },
      error: () => {
        this.uploadingLogo.set(false);
        input.value = '';
      }
    });
  }

  onUploadIcon(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    this.uploadingIcon.set(true);
    this.platform.uploadIcon(file).subscribe({
      next: () => {
        this.uploadingIcon.set(false);
        input.value = '';
      },
      error: () => {
        this.uploadingIcon.set(false);
        input.value = '';
      }
    });
  }

  toggleProjectModule(tenant: TenantRow): void {
    const msg = tenant.projectModuleEnabled
      ? `¿Desactivar el módulo de Proyectos para ${tenant.name}?`
      : `¿Activar el módulo de Proyectos para ${tenant.name}?`;
    if (confirm(msg)) {
      tenant.projectModuleEnabled = !tenant.projectModuleEnabled;
    }
  }
}
