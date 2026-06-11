import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SuperAdminService, DatabaseStats } from '../../services/super-admin.service';
import { ProvisioningService } from '../../services/provisioning.service';
import { ProvisioningProgressComponent } from '../provisioning-progress/provisioning-progress.component';
import { SuperAdminTenant, TenantRegistrationRequest } from '../../models/tenant.model';
import { debounceTime, distinctUntilChanged } from 'rxjs';

const LATAM_COUNTRIES = [
  { code: 'MX', name: 'México', tz: 'America/Mexico_City', currency: 'MXN' },
  { code: 'GT', name: 'Guatemala', tz: 'America/Guatemala', currency: 'GTQ' },
  { code: 'BZ', name: 'Belice', tz: 'America/Belize', currency: 'BZD' },
  { code: 'SV', name: 'El Salvador', tz: 'America/El_Salvador', currency: 'USD' },
  { code: 'HN', name: 'Honduras', tz: 'America/Tegucigalpa', currency: 'HNL' },
  { code: 'NI', name: 'Nicaragua', tz: 'America/Managua', currency: 'NIO' },
  { code: 'CR', name: 'Costa Rica', tz: 'America/Costa_Rica', currency: 'CRC' },
  { code: 'PA', name: 'Panamá', tz: 'America/Panama', currency: 'USD' },
  { code: 'CO', name: 'Colombia', tz: 'America/Bogota', currency: 'COP' },
  { code: 'VE', name: 'Venezuela', tz: 'America/Caracas', currency: 'VES' },
  { code: 'EC', name: 'Ecuador', tz: 'America/Guayaquil', currency: 'USD' },
  { code: 'PE', name: 'Perú', tz: 'America/Lima', currency: 'PEN' },
  { code: 'BO', name: 'Bolivia', tz: 'America/La_Paz', currency: 'BOB' },
  { code: 'BR', name: 'Brasil', tz: 'America/Sao_Paulo', currency: 'BRL' },
  { code: 'PY', name: 'Paraguay', tz: 'America/Asuncion', currency: 'PYG' },
  { code: 'CL', name: 'Chile', tz: 'America/Santiago', currency: 'CLP' },
  { code: 'AR', name: 'Argentina', tz: 'America/Argentina/Buenos_Aires', currency: 'ARS' },
  { code: 'UY', name: 'Uruguay', tz: 'America/Montevideo', currency: 'UYU' },
  { code: 'DO', name: 'República Dominicana', tz: 'America/Santo_Domingo', currency: 'DOP' },
  { code: 'CU', name: 'Cuba', tz: 'America/Havana', currency: 'CUP' },
  { code: 'HT', name: 'Haití', tz: 'America/Port-au-Prince', currency: 'HTG' },
  { code: 'JM', name: 'Jamaica', tz: 'America/Jamaica', currency: 'JMD' },
  { code: 'PR', name: 'Puerto Rico', tz: 'America/Puerto_Rico', currency: 'USD' },
];

@Component({
  selector: 'app-organization-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ProvisioningProgressComponent],
  template: `
    <div class="min-h-screen">
      <div class="max-w-7xl mx-auto px-6 py-8">

        <!-- Header -->
        <div class="flex items-center justify-between mb-10">
          <div>
            <h1 class="text-3xl font-bold" style="color: var(--neutral-700);">Panel de Control</h1>
            <p class="mt-1" style="color: var(--neutral-500);">Super administración de empresas</p>
          </div>
          <button (click)="showForm.set(true)"
                  class="inline-flex items-center px-5 py-2.5 text-white text-sm font-semibold rounded-lg transition-all hover:opacity-90"
                  style="background: var(--brand-primary);">
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            Nuevo empresa
          </button>
        </div>

        <!-- Stats -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-5 mb-5">
          <div class="rounded-xl p-5 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <p class="text-sm font-medium" style="color: var(--neutral-500);">Total</p>
            <p class="mt-2 text-3xl font-bold" style="color: var(--neutral-700);">{{ service.tenants().length }}</p>
          </div>
          <div class="rounded-xl p-5 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <p class="text-sm font-medium" style="color: var(--neutral-500);">Activos</p>
            <p class="mt-2 text-3xl font-bold" style="color: var(--brand-success);">{{ activeCount() }}</p>
          </div>
          <div class="rounded-xl p-5 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <p class="text-sm font-medium" style="color: var(--neutral-500);">Uptime promedio</p>
            <p class="mt-2 text-3xl font-bold" style="color: var(--brand-primary);">{{ avgUptime() }}%</p>
          </div>
          <div class="rounded-xl p-5 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <p class="text-sm font-medium" style="color: var(--neutral-500);">Inactivos</p>
            <p class="mt-2 text-3xl font-bold" style="color: var(--brand-error);">{{ inactiveCount() }}</p>
          </div>
        </div>

        <!-- DB Stats -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mb-10">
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

        <!-- Create Form Modal -->
        @if (showForm()) {
        <div class="fixed inset-0 flex items-center justify-center z-50" style="background: var(--surface-overlay);">
          <div class="rounded-xl p-8 w-full max-w-lg mx-4 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <h2 class="text-xl font-semibold mb-6" style="color: var(--neutral-700);">Registrar empresa</h2>
            <form [formGroup]="tenantForm" (ngSubmit)="submitTenant()" class="space-y-4">

              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Nombre</label>
                <input formControlName="nombre"
                       class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                       style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);"
                       placeholder="Empresa ABC">
              </div>

              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Slug</label>
                <input formControlName="slug"
                       class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                       [style.border-color]="slugValid() ? 'var(--brand-accent)' : 'var(--surface-card-border)'"
                       style="background: var(--surface-card); color: var(--neutral-700);"
                       placeholder="empresa-abc">
                @if (slugError()) {
                <p class="mt-1 text-xs" style="color: var(--brand-error);">{{ slugError() }}</p>
                }
              </div>

              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">País</label>
                <select formControlName="pais" (change)="onCountryChange($event)"
                        class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                        style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);">
                  <option value="" disabled style="background:var(--surface-card);color:var(--neutral-500);">Seleccionar país</option>
                  @for (c of countries; track c.code) {
                  <option [value]="c.code" style="background:var(--surface-card);color:var(--neutral-700);">{{ c.name }} ({{ c.code }})</option>
                  }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Moneda</label>
                  <select formControlName="moneda"
                          class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                          style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);">
                    @for (c of countries; track c.code) {
                    <option [value]="c.currency" style="background:var(--surface-card);color:var(--neutral-700);">{{ c.currency }} — {{ c.name }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Zona horaria</label>
                  <select formControlName="zonaHoraria"
                          class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                          style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);">
                    @for (c of countries; track c.code) {
                    <option [value]="c.tz" style="background:var(--surface-card);color:var(--neutral-700);">{{ c.tz }} — {{ c.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="flex justify-end gap-3 mt-6 pt-4" style="border-top: 1px solid var(--surface-card-border);">
                <button type="button" (click)="showForm.set(false)"
                        class="px-4 py-2 text-sm font-medium rounded-lg transition-all"
                        style="background: var(--surface-card-border); color: var(--neutral-500);">
                  Cancelar
                </button>
                <button type="submit" [disabled]="tenantForm.invalid || submitting()"
                        class="px-5 py-2 text-sm font-semibold rounded-lg text-white transition-all disabled:opacity-40 hover:opacity-90"
                        style="background: var(--brand-primary);">
                  {{ submitting() ? 'Creando...' : 'Crear empresa' }}
                </button>
              </div>
            </form>
          </div>
        </div>
        }

        <!-- Edit Modal -->
        @if (editTenant(); as tenant) {
        <div class="fixed inset-0 flex items-center justify-center z-50" style="background: var(--surface-overlay);">
          <div class="rounded-xl p-8 w-full max-w-lg mx-4 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <h2 class="text-xl font-semibold mb-6" style="color: var(--neutral-700);">Editar empresa</h2>
            <form (ngSubmit)="submitEdit()" class="space-y-4">

              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Nombre</label>
                <input [(ngModel)]="editName" name="editName"
                       class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                       style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);"
                       placeholder="Empresa ABC">
              </div>

              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Slug</label>
                <input [value]="tenant.slug || tenant.tenantId" readonly
                       class="w-full px-3 py-2.5 rounded-lg border text-sm cursor-not-allowed"
                       style="background: var(--neutral-50); border-color: var(--surface-card-border); color: var(--neutral-500);">
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">País</label>
                  <select [(ngModel)]="editCountry" name="editCountry" (change)="onEditCountryChange($event)"
                          class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                          style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);">
                    <option value="" disabled style="background:var(--surface-card);color:var(--neutral-500);">Seleccionar país</option>
                    @for (c of countries; track c.code) {
                    <option [value]="c.code" style="background:var(--surface-card);color:var(--neutral-700);">{{ c.name }} ({{ c.code }})</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Moneda</label>
                  <select [(ngModel)]="editCurrency" name="editCurrency"
                          class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                          style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);">
                    @for (c of countries; track c.code) {
                    <option [value]="c.currency" style="background:var(--surface-card);color:var(--neutral-700);">{{ c.currency }} — {{ c.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <!-- Logo Upload -->
              <div>
                <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">Logo (marca blanca)</label>
                <div class="flex items-center gap-4">
                  @if (editLogoPreview()) {
                  <img [src]="editLogoPreview()" class="w-14 h-14 rounded-lg object-contain border" style="border-color: var(--surface-card-border);">
                  } @else {
                  <div class="w-14 h-14 rounded-lg border flex items-center justify-center text-xs" style="border-color: var(--surface-card-border); color: var(--neutral-400);">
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

              <div class="flex justify-end gap-3 mt-6 pt-4" style="border-top: 1px solid var(--surface-card-border);">
                <button type="button" (click)="closeEdit()"
                        class="px-4 py-2 text-sm font-medium rounded-lg transition-all"
                        style="background: var(--surface-card-border); color: var(--neutral-500);">
                  Cancelar
                </button>
                <button type="submit" [disabled]="editSubmitting()"
                        class="px-5 py-2 text-sm font-semibold rounded-lg text-white transition-all disabled:opacity-40 hover:opacity-90"
                        style="background: var(--brand-primary);">
                  {{ editSubmitting() ? 'Guardando...' : 'Guardar cambios' }}
                </button>
              </div>
            </form>
          </div>
        </div>
        }

        <!-- Table -->
        @if (service.loading()) {
        <div class="text-center py-16">
          <div class="animate-spin rounded-full h-8 w-8 mx-auto" style="border: 2px solid var(--surface-card-border); border-top-color: var(--brand-primary);"></div>
          <p class="mt-3 text-sm" style="color: var(--neutral-500);">Cargando...</p>
        </div>
        } @else {
        <div class="rounded-xl border overflow-hidden" style="background: var(--surface-card); border-color: var(--surface-card-border);">
          <table class="w-full">
            <thead>
              <tr>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Tenant</th>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Schema</th>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Estado</th>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Módulos</th>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Uptime</th>
                <th class="text-right px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Acción</th>
              </tr>
            </thead>
            <tbody class="divide-y" style="border-color: var(--surface-card-border);">
              @for (tenant of service.tenants(); track tenant.id) {
              <tr class="transition-colors hover:opacity-90">
                <td class="px-5 py-4">
                  <p class="text-sm font-medium" style="color: var(--neutral-700);">{{ tenant.tenantId }}</p>
                  <p class="text-xs mt-0.5" style="color: var(--neutral-500);">{{ tenant.nombre || tenant.tenantId }}</p>
                </td>
                <td class="px-5 py-4">
                  <code class="text-xs px-2 py-1 rounded" style="background: var(--brand-primary-light); color: var(--brand-primary);">{{ tenant.schema }}</code>
                </td>
                <td class="px-5 py-4">
                  @if (tenant.status === 'ACTIVE') {
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                        style="background: var(--brand-success); color: white; border: 1px solid var(--brand-success);">
                    <span class="w-1.5 h-1.5 rounded-full" style="background: white;"></span>
                    Activo
                  </span>
                  } @else {
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                        style="background: rgba(255, 77, 109, 0.1); color: var(--brand-error); border: 1px solid rgba(255, 77, 109, 0.3);">
                    <span class="w-1.5 h-1.5 rounded-full" style="background: var(--brand-error);"></span>
                    Inactivo
                  </span>
                  }
                </td>
                <td class="px-5 py-4">
                  <label class="flex items-center gap-2 cursor-pointer select-none">
                    <input type="checkbox"
                           [checked]="service.moduleStatuses()[tenant.tenantId]"
                           (change)="toggleModule(tenant, $event)"
                           class="w-4 h-4 rounded"
                           style="accent-color: var(--brand-primary);">
                    <span class="text-xs font-medium" style="color: var(--neutral-500);">Proyectos</span>
                  </label>
                </td>
                <td class="px-5 py-4">
                  <div class="flex items-center gap-3">
                    <div class="flex-1 h-2 rounded-full" style="background: var(--surface-card-border);">
                      <div class="h-full rounded-full transition-all duration-500"
                           [style.width.%]="tenant.uptime"
                           [style.background]="tenant.uptime >= 99 ? 'var(--brand-accent)' : tenant.uptime >= 95 ? 'var(--brand-primary)' : 'var(--brand-error)'">
                      </div>
                    </div>
                    <span class="text-xs font-medium" style="color: var(--neutral-500);">{{ tenant.uptime }}%</span>
                  </div>
                </td>
                <td class="px-5 py-4 text-right whitespace-nowrap">
                  <button (click)="openEdit(tenant)"
                          class="text-xs font-medium px-3 py-1.5 rounded-lg transition-all hover:opacity-80 mr-2"
                          style="background: var(--surface-card-border); color: var(--brand-primary);">
                    Editar
                  </button>
                  <button (click)="refreshHealth(tenant)"
                          class="text-xs font-medium px-3 py-1.5 rounded-lg transition-all hover:opacity-80"
                          style="background: var(--surface-card-border); color: var(--neutral-500);">
                    Verificar
                  </button>
                </td>
              </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-5 py-16 text-center text-sm" style="color: var(--neutral-500);">
                    No hay empresas registrados
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        }
      </div>
    </div>
    <app-provisioning-progress></app-provisioning-progress>
  `
})
export class OrganizationManagerComponent implements OnInit {
  private fb = inject(FormBuilder);
  service = inject(SuperAdminService);
  provisioning = inject(ProvisioningService);

  countries = LATAM_COUNTRIES;
  showForm = signal(false);
  submitting = signal(false);
  pgSize = signal(0);
  pgError = signal('');
  mongoSize = signal(0);
  mongoError = signal('');
  mongoCollections = signal(0);
  mongoDocuments = signal(0);

  tenantForm: FormGroup;
  slugError = signal('');
  private slugTimeout: any;

  constructor() {
    this.tenantForm = this.fb.group({
      nombre: ['', Validators.required],
      slug: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9]+$/)]],
      pais: ['', Validators.required],
      moneda: ['', Validators.required],
      zonaHoraria: ['', Validators.required]
    });

    this.tenantForm.get('slug')?.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(value => {
        if (value && !/^[a-zA-Z0-9]+$/.test(value)) {
          this.slugError.set('Slug debe ser alfanumérico (solo letras y números)');
        } else {
          this.slugError.set('');
        }
      });
  }

  onCountryChange(event: Event): void {
    const code = (event.target as HTMLSelectElement).value;
    const country = this.countries.find(c => c.code === code);
    if (country) {
      this.tenantForm.patchValue({
        moneda: country.currency,
        zonaHoraria: country.tz
      });
    }
  }

  slugValid(): boolean {
    return this.tenantForm.get('slug')?.valid ?? false;
  }

  ngOnInit(): void {
    this.service.fetchTenants().subscribe(() => {
      this.service.fetchProjectModules().subscribe();
    });
    this.service.getDatabaseStats().subscribe({
      next: (stats: DatabaseStats) => {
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

  activeCount(): number {
    return this.service.tenants().filter(t => t.status === 'ACTIVE').length;
  }

  inactiveCount(): number {
    return this.service.tenants().filter(t => t.status !== 'ACTIVE').length;
  }

  avgUptime(): number {
    const list = this.service.tenants();
    if (list.length === 0) return 0;
    return Math.round(list.reduce((sum, t) => sum + t.uptime, 0) / list.length);
  }

  submitTenant(): void {
    if (this.tenantForm.invalid) return;
    this.submitting.set(true);

    const slug = this.tenantForm.value.slug;
    const vals = this.tenantForm.value;
    const request: TenantRegistrationRequest = {
      nombre: vals.nombre,
      slug,
      logoUrl: '',
      pais: vals.pais,
      moneda: vals.moneda || null,
      zonaHoraria: vals.zonaHoraria || null
    };

    this.provisioning.connect(slug);

    this.service.provisionTenant(request).subscribe({
      next: () => {
        this.submitting.set(false);
        this.showForm.set(false);
        this.tenantForm.reset();
      },
      error: () => this.submitting.set(false)
    });
  }

  refreshHealth(tenant: any): void {
    tenant.uptime = Math.round((97 + Math.random() * 3) * 100) / 100;
    tenant.lastChecked = new Date().toISOString();
  }

  toggleModule(tenant: SuperAdminTenant, event: Event): void {
    const enabled = (event.target as HTMLInputElement).checked;
    this.service.toggleProjectModule(tenant.id, enabled).subscribe({
      next: () => this.service.updateModuleLocally(tenant.tenantId, enabled),
      error: () => this.service.fetchProjectModules().subscribe()
    });
  }

  /* ── Edit modal ── */
  editTenant = signal<SuperAdminTenant | null>(null);
  editName = '';
  editCountry = '';
  editCurrency = '';
  editLogoFile = signal<File | null>(null);
  editLogoPreview = signal<string | null>(null);
  editSubmitting = signal(false);

  openEdit(tenant: SuperAdminTenant): void {
    this.editTenant.set(tenant);
    this.editName = tenant.nombre || '';
    this.editCountry = tenant.pais || '';
    this.editCurrency = tenant.moneda || '';
    this.editLogoFile.set(null);
    this.editLogoPreview.set(tenant.logoUrl || null);
    this.editSubmitting.set(false);
  }

  closeEdit(): void {
    this.editTenant.set(null);
    this.editLogoFile.set(null);
    this.editLogoPreview.set(null);
  }

  onEditCountryChange(event: Event): void {
    const code = (event.target as HTMLSelectElement).value;
    const country = this.countries.find(c => c.code === code);
    if (country) {
      this.editCurrency = country.currency;
    }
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

  submitEdit(): void {
    const tenant = this.editTenant();
    if (!tenant) return;
    this.editSubmitting.set(true);

    const dto: any = {};
    if (this.editName !== (tenant.nombre || '')) dto.nombre = this.editName;
    if (this.editCountry !== (tenant.pais || '')) dto.pais = this.editCountry;
    if (this.editCurrency !== (tenant.moneda || '')) dto.moneda = this.editCurrency;

    const hasChanges = Object.keys(dto).length > 0;
    const logoFile = this.editLogoFile();

    const finish = () => {
      this.editSubmitting.set(false);
      this.closeEdit();
      this.service.fetchTenants().subscribe();
    };

    const doUploadLogo = () => {
      if (logoFile && tenant.slug) {
        this.service.uploadLogo(tenant.slug, logoFile).subscribe({
          next: (res: any) => {
            this.service.updateTenantLocally(tenant.id, { logoUrl: res?.logoUrl || `/logos/${tenant.slug}` });
            finish();
          },
          error: (err) => {
            console.error('Error al subir logo:', err);
            finish();
          }
        });
      } else {
        finish();
      }
    };

    if (hasChanges) {
      this.service.updateTenant(tenant.id, dto).subscribe({
        next: () => doUploadLogo(),
        error: () => {
          this.editSubmitting.set(false);
          alert('Error al guardar los cambios');
        }
      });
    } else {
      doUploadLogo();
    }
  }

  formatBytes(bytes: number): string {
    if (!bytes || bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const val = bytes / Math.pow(1024, i);
    return `${val.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
  }
}
