import { Component, inject, input, output, signal, DestroyRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Sprint } from '../../../core/types/domain.types';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-create-sprint-dialog',
  standalone: true,
  imports: [FormsModule, ToastModule],
  providers: [MessageService],
  template: `
    @if (visible()) {
      <div class="modal-overlay" (click)="cancel()">
        <div class="modal-card" (click)="$event.stopPropagation()" style="max-width:520px;">
          <div class="flex items-center justify-between px-6 py-4 border-b" style="border-color:var(--surface-card-border);">
            <h2 class="text-base font-bold" style="color:var(--neutral-700);">Nuevo Sprint</h2>
            <button (click)="cancel()" class="text-xl leading-none font-bold" style="background:transparent;border:none;color:var(--neutral-400);cursor:pointer;">&times;</button>
          </div>

          <div class="p-6">
            <form #sprintForm="ngForm" (ngSubmit)="confirm()">
              <div class="flex flex-col gap-1.5 mb-4">
                <label for="name" class="text-sm font-semibold" style="color:var(--neutral-600);">Nombre del Sprint *</label>
                <input
                  id="name" type="text"
                  [(ngModel)]="name" name="name" #nameField="ngModel"
                  required minlength="3" maxlength="100"
                  placeholder="Ej: Sprint 3 — Integraciones"
                  class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                  style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
                />
                @if (nameField.invalid && (nameField.dirty || nameField.touched)) {
                  <span class="text-xs font-medium" style="color:var(--brand-error);">Mínimo 3 caracteres</span>
                }
              </div>

              <div class="flex flex-col gap-1.5 mb-4">
                <label for="goal" class="text-sm font-semibold" style="color:var(--neutral-600);">Objetivo</label>
                <textarea
                  id="goal"
                  [(ngModel)]="goal" name="goal"
                  rows="3"
                  placeholder="¿Qué se espera lograr en este sprint?"
                  class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none resize-y"
                  style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
                ></textarea>
              </div>

              @if (hasActiveSprint()) {
                <div class="mb-4 p-3 border rounded-lg text-sm text-center" style="background:rgba(255,179,0,0.15);border-color:var(--brand-warning);color:var(--brand-warning);">
                  Ya existe un sprint activo. Complétalo antes de crear uno nuevo.
                </div>
              }

              <div class="flex gap-4 mb-4">
                <div class="flex-1 flex flex-col gap-1.5">
                  <label for="startDate" class="text-sm font-semibold" style="color:var(--neutral-600);">Fecha de inicio *</label>
                  <input
                    id="startDate" type="date"
                    [(ngModel)]="startDate" name="startDate" #startField="ngModel"
                    required
                    class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                    style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
                  />
                </div>

                <div class="flex-1 flex flex-col gap-1.5">
                  <label for="endDate" class="text-sm font-semibold" style="color:var(--neutral-600);">Fecha de fin *</label>
                  <input
                    id="endDate" type="date"
                    [(ngModel)]="endDate" name="endDate" #endField="ngModel"
                    required
                    class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                    style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
                  />
                </div>
              </div>

              @if (dateError()) {
                <div class="mb-4 p-3 border rounded-lg text-sm text-center" style="background:var(--brand-error-light);border-color:var(--brand-error);color:var(--brand-error);">
                  {{ dateError() }}
                </div>
              }

              <div class="flex items-center justify-end gap-3 mt-6">
                <button type="button" (click)="cancel()"
                  class="px-4 py-2 text-sm font-semibold rounded-lg transition-all hover:opacity-80"
                  style="background:transparent;color:var(--neutral-500);border:1px solid var(--neutral-300);cursor:pointer;">
                  Cancelar
                </button>
                <button type="submit" [disabled]="sprintForm.invalid || hasActiveSprint() || isCreating()"
                  class="px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90 disabled:opacity-40"
                  style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
                  <span class="flex items-center gap-1.5">
                    {{ isCreating() ? 'Creando...' : 'Crear Sprint' }}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }

    <p-toast />
  `,
  styles: [`
    .modal-overlay {
      position: fixed; inset: 0; z-index: 1000;
      background: rgba(0,0,0,0.4);
      display: flex; align-items: center; justify-content: center;
    }
    .modal-card {
      width: 100%; margin: 1rem;
      background: var(--surface-card);
      border-radius: 0.75rem;
      box-shadow: 0 20px 60px rgba(0,0,0,0.2);
    }
  `]
})
export class CreateSprintDialogComponent {
  private readonly messageService = inject(MessageService);
  private readonly api = inject(ApiService);

  private readonly destroyRef = inject(DestroyRef);

  readonly visible = input(false);
  readonly projectId = input.required<string>();
  readonly existingSprints = input<Sprint[]>([]);
  readonly onCancel = output<void>();
  readonly sprintCreated = output<Sprint>();

  readonly name = signal('');
  readonly goal = signal('');
  readonly startDate = signal('');
  readonly endDate = signal('');
  readonly isCreating = signal(false);

  readonly hasActiveSprint = () =>
    this.existingSprints().some(s => s.status === 'ACTIVE');

  readonly dateError = () => {
    const s = this.startDate();
    const e = this.endDate();
    if (!s || !e) return null;
    const start = new Date(s);
    const end = new Date(e);
    const diff = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
    if (diff < 7) return 'El sprint debe durar al menos 7 días.';
    return null;
  };

  confirm(): void {
    if (this.isCreating()) return;
    const startDateVal = this.startDate();
    const endDateVal = this.endDate();
    if (!startDateVal || !endDateVal) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Debes seleccionar fecha de inicio y fin' });
      return;
    }

    this.isCreating.set(true);

    const payload = {
      name: this.name(),
      goal: this.goal() || undefined,
      startDate: startDateVal,
      endDate: endDateVal,
    };

    this.api.createSprint(this.projectId(), payload).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (sprint) => {
        this.isCreating.set(false);
        this.reset();
        this.onCancel.emit();
        this.sprintCreated.emit(sprint);
      },
      error: (err) => {
        console.error('Create sprint error:', err);
        this.isCreating.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || err?.message || 'No se pudo crear el sprint',
        });
      },
    });
  }

  cancel(): void {
    this.reset();
    this.onCancel.emit();
  }

  private reset(): void {
    this.name.set('');
    this.goal.set('');
    this.startDate.set('');
    this.endDate.set('');
    this.isCreating.set(false);
  }
}
