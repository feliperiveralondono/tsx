import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TenantService } from '../../services/tenant.service';
import { ProvisioningService } from '../../services/provisioning.service';
import { ProvisioningProgressComponent } from '../provisioning-progress/provisioning-progress.component';
import { CreateTenantRequest, CountryInfo, DocumentTypeInfo } from '../../models/tenant.model';

@Component({
  selector: 'app-tenant-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ProvisioningProgressComponent],
  template: `
    <div class="min-h-screen p-8" style="background:var(--neutral-50);">
      <div class="max-w-7xl mx-auto">

        <!-- Notification -->
        @if (notification(); as msg) {
        <div class="mb-4 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2 border" [style]="msg.type === 'success' ? {background:'var(--brand-success)',color:'white',borderColor:'var(--brand-success)'} : {background:'var(--brand-error)',color:'white',borderColor:'var(--brand-error)'}">
          <span>{{ msg.message }}</span>
          <button (click)="notification.set(null)" class="ml-auto text-current opacity-60 hover:opacity-100">&times;</button>
        </div>
        }

        <!-- Header -->
        <div class="flex items-center justify-between mb-8">
          <div>
            <h1 class="text-3xl font-bold" style="color:var(--neutral-700);">Super Administraci&oacute;n</h1>
            <p class="mt-1 text-sm" style="color:var(--neutral-500);">Gesti&oacute;n centralizada de empresas</p>
          </div>
          <button (click)="openCreateForm()"
                  class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg shadow-sm transition-colors" style="background:var(--brand-primary);color:white;">
            <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            Aprovisionar nuevo cliente
          </button>
        </div>

        <!-- Create/Edit Form Modal -->
        @if (showForm()) {
        <div class="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div class="bg-white rounded-xl shadow-2xl p-8 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <h2 class="text-xl font-semibold mb-6" style="color:var(--neutral-700);">
              {{ editingTenant ? 'Editar empresa' : 'Nuevo empresa' }}
            </h2>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">ID del Tenant</label>
                <input [(ngModel)]="formData.tenantId" [readonly]="!!editingTenant"
                       class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);"
                       placeholder="ej: cliente-abc">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">Esquema</label>
                <input [(ngModel)]="formData.schema" [readonly]="!!editingTenant"
                       class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);"
                       placeholder="ej: cliente_abc_schema">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">Nombre de empresa</label>
                <input [(ngModel)]="formData.nombre"
                       class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);"
                       placeholder="Nombre de la empresa">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">Pa&iacute;s</label>
                <select [(ngModel)]="formData.pais" (change)="onCountryChange()"
                        class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);">
                  <option value="">Seleccionar pa&iacute;s...</option>
                  @for (c of countries; track c.code) {
                  <option [value]="c.code">{{ c.name }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">Moneda</label>
                <input [(ngModel)]="formData.moneda" readonly
                       class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);background:var(--neutral-50);"
                       placeholder="Se auto-completa">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">Idioma</label>
                <input [(ngModel)]="formData.idioma" readonly
                       class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);background:var(--neutral-50);"
                       placeholder="Se auto-completa">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">Zona horaria</label>
                <input [(ngModel)]="formData.zonaHoraria" readonly
                       class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);background:var(--neutral-50);"
                       placeholder="Se auto-completa">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">Tipo de documento</label>
                <select [(ngModel)]="formData.tipoDocumento"
                        class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);">
                  <option value="">Seleccionar...</option>
                  @for (d of documentTypes; track d.code) {
                  <option [value]="d.code">{{ d.code }} - {{ d.description }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">N&uacute;mero de documento</label>
                <input [(ngModel)]="formData.numeroDocumento"
                       class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);"
                       placeholder="N&uacute;mero de identifcaci&oacute;n">
              </div>
              <div class="col-span-2">
                <label class="block text-sm font-medium mb-1" style="color:var(--neutral-600);">Health Check URL</label>
                <input [(ngModel)]="formData.healthCheckUrl"
                       class="w-full px-3 py-2 border rounded-lg text-sm" style="border-color:var(--neutral-200);"
                       placeholder="https://cliente-abc.com/health">
              </div>
              <div class="col-span-2">
                <label class="block text-sm font-medium mb-2" style="color:var(--neutral-600);">Logo (marca blanca)</label>
                <div class="flex items-center gap-4">
                  @if (editLogoPreview()) {
                  <img [src]="editLogoPreview()" class="w-14 h-14 rounded-lg object-contain border" style="border-color: var(--neutral-200);">
                  } @else {
                  <div class="w-14 h-14 rounded-lg border flex items-center justify-center text-xs" style="border-color: var(--neutral-200); color: var(--neutral-400);">
                    Sin logo
                  </div>
                  }
                  <label class="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all hover:opacity-90 text-white"
                         style="background: var(--brand-primary);">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                    </svg>
                    {{ editLogoFile() ? 'Cambiar' : 'Subir logo' }}
                    <input type="file" accept="image/png,image/jpeg" (change)="onEditLogoSelected($event)" class="hidden">
                  </label>
                  @if (editLogoFile()) {
                  <span class="text-xs" style="color: var(--neutral-500);">{{ editLogoFile()?.name }}</span>
                  }
                </div>
                <p class="mt-1.5 text-xs" style="color: var(--neutral-400);">PNG o JPG, máximo 2MB</p>
              </div>
            </div>

            <div class="mt-6 flex justify-end gap-3">
              <button (click)="closeForm()"
                      class="px-4 py-2 text-sm font-medium rounded-lg transition-colors" style="color:var(--neutral-600);background:var(--surface-page);">
                Cancelar
              </button>
              <button (click)="saveTenant()"
                      [disabled]="saving()"
                      class="px-4 py-2 text-sm font-medium rounded-lg disabled:opacity-50 transition-colors" style="background:var(--brand-primary);color:white;">
                {{ saving() ? 'Guardando...' : (editingTenant ? 'Guardar cambios' : 'Crear empresa') }}
              </button>
            </div>
          </div>
        </div>
        }

        <!-- Stats Cards -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div class="bg-white rounded-xl shadow-sm border p-6" style="border-color:var(--neutral-100);">
            <p class="text-sm font-medium" style="color:var(--neutral-500);">Total empresas</p>
            <p class="mt-2 text-3xl font-bold" style="color:var(--neutral-700);">{{ service.tenants().length }}</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border p-6" style="border-color:var(--neutral-100);">
            <p class="text-sm font-medium" style="color:var(--neutral-500);">Activos</p>
            <p class="mt-2 text-3xl font-bold" style="color:var(--brand-success);">{{ service.activeTenants().length }}</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border p-6" style="border-color:var(--neutral-100);">
            <p class="text-sm font-medium" style="color:var(--neutral-500);">Inactivos / Fallos</p>
            <p class="mt-2 text-3xl font-bold" style="color:var(--brand-error);">{{ service.inactiveTenants().length }}</p>
          </div>
          <div class="bg-white rounded-xl shadow-sm border p-6" style="border-color:var(--neutral-100);">
            <p class="text-sm font-medium" style="color:var(--neutral-500);">Con configuraci&oacute;n</p>
            <p class="mt-2 text-3xl font-bold" style="color:var(--brand-primary);">{{ configuredCount() }}</p>
          </div>
        </div>

        <!-- DB Stats -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          <div class="rounded-xl p-5 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <div class="flex items-center gap-2 mb-2">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="var(--brand-primary)" stroke-width="2">
                <ellipse cx="12" cy="5" rx="9" ry="3"/>
                <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
                <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
              </svg>
              <p class="text-sm font-medium" style="color: var(--neutral-500);">PostgreSQL</p>
            </div>
            @if (pgError()) {
            <p class="text-xs" style="color: var(--brand-error);">{{ pgError() }}</p>
            } @else {
            <p class="text-2xl font-bold" style="color: var(--brand-primary);">{{ formatBytes(pgSize()) }}</p>
            }
          </div>
          <div class="rounded-xl p-5 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <div class="flex items-center gap-2 mb-2">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="var(--brand-primary)" stroke-width="2">
                <ellipse cx="12" cy="5" rx="9" ry="3"/>
                <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
                <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
              </svg>
              <p class="text-sm font-medium" style="color: var(--neutral-500);">MongoDB</p>
            </div>
            @if (mongoError()) {
            <p class="text-xs" style="color: var(--brand-error);">{{ mongoError() }}</p>
            } @else {
            <p class="text-2xl font-bold" style="color: var(--brand-primary);">{{ formatBytes(mongoSize()) }}</p>
            <p class="text-xs mt-1" style="color: var(--neutral-500);">
              {{ mongoCollections() }} colecciones · {{ mongoDocuments() }} documentos
            </p>
            }
          </div>
        </div>

        <!-- Loading State -->
        @if (service.loading()) {
        <div class="text-center py-12">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 mx-auto" style="border-color:var(--brand-primary);"></div>
          <p class="mt-3 text-sm" style="color:var(--neutral-500);">Cargando empresas...</p>
        </div>
        }

        <!-- Table -->
        @if (!service.loading()) {
        <div class="bg-white rounded-xl shadow-sm border overflow-hidden" style="border-color:var(--neutral-100);">
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b" style="border-color:var(--neutral-100);background:var(--surface-page);">
                  <th class="text-left px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">Empresa</th>
                  <th class="text-left px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">ID</th>
                  <th class="text-left px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">Pa&iacute;s</th>
                  <th class="text-left px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">Documento</th>
                  <th class="text-left px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">Estado</th>
                  <th class="text-left px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">M&oacute;dulos</th>
                  <th class="text-right px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">PG</th>
                  <th class="text-right px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">Mongo docs</th>
                  <th class="text-left px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">Health</th>
                  <th class="text-right px-4 py-4 text-xs font-semibold uppercase" style="color:var(--neutral-500);">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y">
                @for (tenant of service.tenants(); track tenant.id) {
                <tr class="transition-colors">
                  <td class="px-4 py-4">
                    <span class="text-sm font-medium" style="color:var(--neutral-700);">{{ tenant.nombre || tenant.tenantId }}</span>
                    <span class="text-xs" style="color:var(--neutral-400);">{{ tenant.moneda || '—' }} {{ tenant.zonaHoraria ? '| ' + tenant.zonaHoraria : '' }}</span>
                  </td>
                  <td class="px-4 py-4">
                    <code class="text-xs" style="color:var(--neutral-600);">{{ tenant.tenantId }}</code>
                  </td>
                  <td class="px-4 py-4">
                    <span class="text-sm" style="color:var(--neutral-600);">{{ countryName(tenant.pais) || '—' }}</span>
                  </td>
                  <td class="px-4 py-4">
                    @if (tenant.tipoDocumento) {
                    <span class="text-xs" style="color:var(--neutral-600);">{{ tenant.tipoDocumento }}: {{ tenant.numeroDocumento || '—' }}</span>
                    } @else {
                    <span class="text-sm" style="color:var(--neutral-400);">—</span>
                    }
                  </td>
                  <td class="px-4 py-4">
                    @if (tenant.status === 'ACTIVE') {
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border" style="background:var(--brand-success);color:white;border-color:var(--brand-success);">
                      <span class="w-1.5 h-1.5 rounded-full" style="background:white;"></span>
                      Activo
                    </span>
                    } @else if (tenant.status === 'INACTIVE') {
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border" style="background:var(--surface-page);color:var(--neutral-600);border-color:var(--neutral-100);">
                      <span class="w-1.5 h-1.5 rounded-full" style="background:var(--neutral-400);"></span>
                      Inactivo
                    </span>
                    } @else {
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border" style="background:var(--brand-error);color:white;border-color:var(--brand-error);">
                      <span class="w-1.5 h-1.5 rounded-full" style="background:white;"></span>
                      Fallo
                    </span>
                    }
                  </td>
                  <td class="px-4 py-4">
                    <label class="flex items-center gap-2 cursor-pointer select-none">
                      <input type="checkbox"
                             [checked]="service.moduleStatuses()[tenant.tenantId]"
                             (change)="toggleModule(tenant, $event)"
                             class="w-4 h-4 rounded"
                             style="accent-color: var(--brand-primary);">
                      <span class="text-xs font-medium" style="color:var(--neutral-500);">Proyectos</span>
                    </label>
                  </td>
                  <td class="px-4 py-4 text-right">
                    <span class="text-xs font-mono" style="color:var(--neutral-600);">{{ formatTenantPg(tenant.tenantId) }}</span>
                  </td>
                  <td class="px-4 py-4 text-right">
                    <span class="text-xs font-mono" style="color:var(--neutral-600);">{{ formatTenantMongo(tenant.tenantId) }}</span>
                  </td>
                  <td class="px-4 py-4">
                    @if (tenant.healthCheckUrl) {
                    <button (click)="checkHealth(tenant.healthCheckUrl!)"
                            class="text-xs font-medium" style="color:var(--brand-primary);">
                      Verificar
                    </button>
                    } @else {
                    <span class="text-sm" style="color:var(--neutral-400);">—</span>
                    }
                  </td>
                  <td class="px-4 py-4 text-right whitespace-nowrap">
                    <button (click)="openEditForm(tenant)"
                            class="text-xs font-medium mr-3" style="color:var(--brand-primary);">
                      Editar
                    </button>
                    <button (click)="deleteTenant(tenant)"
                            class="text-xs font-medium" style="color:var(--brand-error);">
                      Eliminar
                    </button>
                  </td>
                </tr>
                } @empty {
                <tr>
                  <td colspan="10" class="px-4 py-12 text-center text-sm" style="color:var(--neutral-400);">
                    No hay empresas registrados
                  </td>
                </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        }
      </div>
    </div>
    <app-provisioning-progress/>
  `
})
export class TenantDashboardComponent implements OnInit {
  private http = inject(HttpClient);
  service = inject(TenantService);
  provisioningService = inject(ProvisioningService);
  showForm = signal(false);
  saving = signal(false);
  notification = signal<{ message: string; type: 'success' | 'error' } | null>(null);

  editingTenant: any = null;
  countries: CountryInfo[] = [];
  documentTypes: DocumentTypeInfo[] = [];

  formData: CreateTenantRequest = {
    tenantId: '', schema: '', healthCheckUrl: '',
    nombre: '', pais: '', idioma: '', moneda: '', zonaHoraria: '',
    tipoDocumento: '', numeroDocumento: ''
  };

  /* DB stats */
  pgSize = signal(0);
  pgError = signal('');
  mongoSize = signal(0);
  mongoError = signal('');
  mongoCollections = signal(0);
  mongoDocuments = signal(0);
  dbSizes = signal<Record<string, { pgSizeBytes: number; mongoDocCount: number }>>({});

  /* Logo upload */
  editLogoFile = signal<File | null>(null);
  editLogoPreview = signal<string | null>(null);

  constructor() {}

  ngOnInit(): void {
    this.service.fetchTenants().subscribe({
      next: () => this.service.fetchProjectModules().subscribe(),
      error: () => this.showNotification('Error al cargar la lista de empresas', 'error')
    });
    this.service.getCountries().subscribe({
      next: c => this.countries = c,
      error: () => this.showNotification('Error al cargar paises', 'error')
    });
    this.fetchDbStats();
    this.fetchDbSizes();
  }

  private fetchDbSizes(): void {
    this.http.get<any[]>('/admin/tenants/db-sizes').subscribe({
      next: (sizes) => {
        const map: Record<string, { pgSizeBytes: number; mongoDocCount: number }> = {};
        for (const s of sizes) {
          map[s.tenantId] = { pgSizeBytes: s.pgSizeBytes ?? 0, mongoDocCount: s.mongoDocCount ?? 0 };
        }
        this.dbSizes.set(map);
      }
    });
  }

  private fetchDbStats(): void {
    this.http.get<any>('/admin/tenants/db-stats').subscribe({
      next: (stats) => {
        if (stats.postgres?.error) {
          this.pgError.set(stats.postgres.error);
        } else {
          this.pgSize.set(stats.postgres?.sizeBytes ?? 0);
        }
        if (stats.mongodb?.error) {
          this.mongoError.set(stats.mongodb.error);
        } else {
          this.mongoSize.set(stats.mongodb?.sizeBytes ?? 0);
          this.mongoCollections.set(stats.mongodb?.collections ?? 0);
          this.mongoDocuments.set(stats.mongodb?.documents ?? 0);
        }
      },
      error: () => {
        this.pgError.set('Error al obtener estadísticas');
        this.mongoError.set('Error al obtener estadísticas');
      }
    });
  }

  get configuredCount(): () => number {
    return () => this.service.tenants().filter(t => t.pais && t.moneda).length;
  }

  countryName(code: string | undefined): string {
    if (!code) return '';
    return this.countries.find(c => c.code === code)?.name || code;
  }

  onCountryChange(): void {
    const country = this.countries.find(c => c.code === this.formData.pais);
    if (country) {
      this.formData.moneda = country.currency;
      this.formData.idioma = country.language;
      this.formData.zonaHoraria = country.timezone;
    } else {
      this.formData.moneda = '';
      this.formData.idioma = '';
      this.formData.zonaHoraria = '';
    }
    this.documentTypes = [];
    if (this.formData.pais) {
      this.service.getDocumentTypes(this.formData.pais).subscribe({
        next: (res: any) => {
          const key = Object.keys(res)[0];
          this.documentTypes = res[key] || [];
        }
      });
    }
  }

  openCreateForm(): void {
    this.editingTenant = null;
    this.formData = { tenantId: '', schema: '', healthCheckUrl: '', nombre: '', pais: '', idioma: '', moneda: '', zonaHoraria: '', tipoDocumento: '', numeroDocumento: '' };
    this.editLogoFile.set(null);
    this.editLogoPreview.set(null);
    this.documentTypes = [];
    this.showForm.set(true);
  }

  openEditForm(tenant: any): void {
    this.editingTenant = tenant;
    this.formData = {
      tenantId: tenant.tenantId,
      schema: tenant.schema,
      healthCheckUrl: tenant.healthCheckUrl || '',
      nombre: tenant.nombre || '',
      pais: tenant.pais || '',
      idioma: tenant.idioma || '',
      moneda: tenant.moneda || '',
      zonaHoraria: tenant.zonaHoraria || '',
      tipoDocumento: tenant.tipoDocumento || '',
      numeroDocumento: tenant.numeroDocumento || ''
    };
    this.editLogoFile.set(null);
    this.editLogoPreview.set(tenant.logoUrl || null);
    this.documentTypes = [];
    if (this.formData.pais) {
      this.service.getDocumentTypes(this.formData.pais).subscribe({
        next: (res: any) => {
          const key = Object.keys(res)[0];
          this.documentTypes = res[key] || [];
        }
      });
    }
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingTenant = null;
  }

  private showNotification(message: string, type: 'success' | 'error'): void {
    this.notification.set({ message, type });
    setTimeout(() => this.notification.set(null), 4000);
  }

  saveTenant(): void {
    this.saving.set(true);
    if (this.editingTenant) {
      this.service.updateTenant(this.editingTenant.id, this.formData).subscribe({
        next: () => {
          const logoFile = this.editLogoFile();
          if (logoFile) {
            const slug = this.editingTenant.slug || this.editingTenant.tenantId;
            this.service.uploadLogo(slug, logoFile).subscribe({
              next: () => { this.service.fetchTenants().subscribe(); this.saving.set(false); this.closeForm(); this.showNotification('Empresa actualizada correctamente', 'success'); },
              error: (err) => {
                console.error('Error al subir logo:', err);
                let detail = 'Error ' + (err.status || 'desconocido');
                if (err.status === 400) detail += ': El archivo debe ser PNG o JPG y no superar 2MB';
                else if (err.status === 401 || err.status === 403) detail += ': No autorizado, intenta iniciar sesión de nuevo';
                else if (err.status === 404) detail += ': No se encontró la empresa';
                else if (err.error?.message) detail += ': ' + err.error.message;
                this.saving.set(false); this.closeForm();
                this.showNotification('Empresa actualizada, pero el logo no pudo subirse (' + detail + ')', 'error');
              }
            });
          } else {
            this.saving.set(false);
            this.closeForm();
            this.showNotification('Empresa actualizada correctamente', 'success');
          }
        },
        error: () => { this.saving.set(false); this.showNotification('Error al guardar los cambios', 'error'); }
      });
    } else {
      this.service.createTenant(this.formData).subscribe({
        next: (tenant) => {
          this.provisioningService.connect(tenant.tenantId);
          const logoFile = this.editLogoFile();
          if (logoFile) {
            this.service.uploadLogo(tenant.tenantId, logoFile).subscribe({
              error: (err) => {
                console.error('Error al subir logo:', err);
                this.showNotification('Empresa creada, pero el logo no pudo subirse', 'error');
              }
            });
          }
          this.saving.set(false);
          this.closeForm();
          this.showNotification('Empresa creada correctamente', 'success');
        },
        error: () => { this.saving.set(false); this.showNotification('Error al crear la empresa', 'error'); }
      });
    }
  }

  toggleModule(tenant: any, event: Event): void {
    const enabled = (event.target as HTMLInputElement).checked;
    this.service.toggleProjectModule(tenant.id, enabled).subscribe({
      next: () => this.service.updateModuleLocally(tenant.tenantId, enabled),
      error: () => this.service.fetchProjectModules().subscribe()
    });
  }

  deleteTenant(tenant: any): void {
    if (tenant.tenantId === 'default') {
      alert('No se puede eliminar el empresa por defecto');
      return;
    }
    if (!confirm(`Eliminar empresa "${tenant.tenantId}"? Esta accion no se puede deshacer.`)) return;
    this.service.deleteTenant(tenant.id).subscribe({
      error: (err) => alert(err.error?.message || 'Error al eliminar la empresa. Verifique que no tenga datos asociados.')
    });
  }

  checkHealth(url: string): void {
    this.service.checkHealth(url).subscribe({
      next: () => alert('Health check: OK'),
      error: () => alert('Health check: FAILED')
    });
  }

  onEditLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('La imagen no debe superar los 2MB');
      return;
    }
    this.editLogoFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.editLogoPreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  formatTenantPg(tenantId: string): string {
    const sz = this.dbSizes()[tenantId];
    return sz ? this.formatBytes(sz.pgSizeBytes) : '—';
  }

  formatTenantMongo(tenantId: string): string {
    const sz = this.dbSizes()[tenantId];
    return sz ? sz.mongoDocCount.toLocaleString() : '—';
  }

  formatBytes(bytes: number): string {
    if (!bytes || bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const val = bytes / Math.pow(1024, i);
    return `${val.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
  }
}
