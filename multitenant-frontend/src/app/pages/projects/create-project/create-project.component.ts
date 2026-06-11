import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import type { ProjectStatus, Visibility } from '../../../core/types/domain.types';
import { ApiService } from '../../../core/services/api.service';
import { ToastService } from '../../../services/toast.service';

const STATUS_OPTIONS: { label: string; value: ProjectStatus }[] = [
  { label: 'Planificado', value: 'PLANNING' },
  { label: 'Activo', value: 'ACTIVE' },
  { label: 'En espera', value: 'ON_HOLD' },
];

const VISIBILITY_OPTIONS: { label: string; value: Visibility }[] = [
  { label: 'Público', value: 'PUBLIC' },
  { label: 'Privado', value: 'PRIVATE' },
];

@Component({
  selector: 'app-create-project',
  standalone: true,
  imports: [FormsModule, PageHeaderComponent],
  template: `
    <app-page-header title="Nuevo Proyecto" subtitle="Crea un nuevo proyecto de desarrollo" />

    <div class="p-6" style="max-width:720px;">
      <div class="rounded-xl p-6 border" style="background:var(--surface-card);border-color:var(--surface-card-border);">
        <form #projectForm="ngForm" (ngSubmit)="onSubmit()">
          <div class="flex flex-col gap-1.5 mb-4">
            <label for="name" class="text-sm font-semibold" style="color:var(--neutral-600);">Nombre del Proyecto *</label>
            <input
              id="name" type="text"
              [(ngModel)]="model().name" name="name" #nameField="ngModel"
              required minlength="3" maxlength="100"
              placeholder="Ej: Portal Cliente"
              class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
              style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
            />
            @if (nameField.invalid && (nameField.dirty || nameField.touched)) {
              <span class="text-xs font-medium" style="color:var(--brand-error);">Mínimo 3 caracteres</span>
            }
          </div>

          <div class="flex flex-col gap-1.5 mb-4">
            <label for="description" class="text-sm font-semibold" style="color:var(--neutral-600);">Descripción</label>
            <textarea
              id="description"
              [(ngModel)]="model().description" name="description"
              rows="4"
              placeholder="Describe el propósito del proyecto..."
              class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none resize-y"
              style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
            ></textarea>
          </div>

          <div class="flex gap-4 mb-4">
            <div class="flex-1 flex flex-col gap-1.5">
              <label for="status" class="text-sm font-semibold" style="color:var(--neutral-600);">Estado</label>
              <select
                id="status" name="status"
                [(ngModel)]="model().status"
                class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);">
                @for (opt of STATUS_OPTIONS; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>

            <div class="flex-1 flex flex-col gap-1.5">
              <label for="visibility" class="text-sm font-semibold" style="color:var(--neutral-600);">Visibilidad</label>
              <select
                id="visibility" name="visibility"
                [(ngModel)]="model().visibility"
                class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);">
                @for (opt of VISIBILITY_OPTIONS; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>
          </div>

          <div class="flex gap-4 mb-4">
            <div class="flex-1 flex flex-col gap-1.5">
              <label for="startDate" class="text-sm font-semibold" style="color:var(--neutral-600);">Fecha de Inicio</label>
              <input
                id="startDate" type="date"
                [(ngModel)]="model().startDate" name="startDate"
                class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
              />
            </div>

            <div class="flex-1 flex flex-col gap-1.5">
              <label for="dueDate" class="text-sm font-semibold" style="color:var(--neutral-600);">Fecha de Fin</label>
              <input
                id="dueDate" type="date"
                [(ngModel)]="model().dueDate" name="dueDate"
                class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
              />
            </div>
          </div>

          @if (error()) {
            <div class="mb-4 p-3 border rounded-lg text-sm text-center" style="background:var(--brand-error-light);border-color:var(--brand-error);color:var(--brand-error);">
              {{ error() }}
            </div>
          }
          <div class="flex items-center justify-end gap-3 mt-6">
            <button type="button" (click)="cancel()"
              class="px-4 py-2 text-sm font-semibold rounded-lg transition-all hover:opacity-80"
              style="background:transparent;color:var(--neutral-500);border:1px solid var(--neutral-300);cursor:pointer;">
              Cancelar
            </button>
            <button type="submit" [disabled]="projectForm.invalid || submitting()"
              class="px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90 disabled:opacity-40"
              style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
              <span class="flex items-center gap-1.5">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
                {{ submitting() ? 'Creando...' : 'Crear Proyecto' }}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class CreateProjectComponent {
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly STATUS_OPTIONS = STATUS_OPTIONS;
  readonly VISIBILITY_OPTIONS = VISIBILITY_OPTIONS;

  readonly submitting = signal(false);
  readonly error = signal('');

  readonly model = signal<{
    name: string;
    description: string;
    status: ProjectStatus;
    visibility: Visibility;
    startDate: string;
    dueDate: string;
  }>({
    name: '',
    description: '',
    status: 'PLANNING',
    visibility: 'PRIVATE',
    startDate: '',
    dueDate: '',
  });

  onSubmit(): void {
    const m = this.model();
    if (!m.name || m.name.length < 3) return;
    this.submitting.set(true);
    this.error.set('');

    this.api.createProject({
      name: m.name,
      description: m.description,
      visibility: m.visibility,
      startDate: m.startDate || undefined,
      dueDate: m.dueDate || undefined,
    }).subscribe({
      next: () => {
        this.toast.show('Proyecto creado exitosamente', 'success');
        this.router.navigate(['/admin/scrum/projects']);
      },
      error: (err) => {
        this.submitting.set(false);
        console.error('Create project error:', err);
        const msg = err.error?.message || err.message || err.statusText || 'Error desconocido';
        const status = err.status ? ` (${err.status})` : '';
        this.error.set(`Error al crear el proyecto: ${msg}${status}`);
        this.toast.show(`Error al crear el proyecto: ${msg}${status}`, 'error');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/admin/scrum/projects']);
  }
}
