import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { DecimalPipe } from '@angular/common';
import type { Priority, ProjectTask, TaskType } from '../../../core/types/domain.types';
import { ApiService } from '../../../core/services/api.service';
import { AttachmentsService } from '../../../core/services/attachments.service';

const PRIORITY_OPTIONS: { label: string; value: Priority }[] = [
  { label: 'Baja', value: 'LOW' },
  { label: 'Media', value: 'MEDIUM' },
  { label: 'Alta', value: 'HIGH' },
  { label: 'Crítica', value: 'CRITICAL' },
];

const TYPE_OPTIONS: { label: string; value: TaskType }[] = [
  { label: 'Tarea', value: 'TASK' },
  { label: 'Historia', value: 'USER_STORY' },
  { label: 'Bug', value: 'BUG' },
  { label: 'Spike', value: 'SPIKE' },
];

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
];

@Component({
  selector: 'app-create-task-dialog',
  standalone: true,
  imports: [FormsModule, ToastModule, DecimalPipe],
  providers: [MessageService],
  template: `
    @if (visible()) {
      <div class="modal-overlay" (click)="cancel()">
        <div class="modal-card" (click)="$event.stopPropagation()" style="max-width:520px;">
          <div class="flex items-center justify-between px-6 py-4 border-b" style="border-color:var(--surface-card-border);">
            <h2 class="text-base font-bold" style="color:var(--neutral-700);">
              @if (step() === 'form') {
                Nueva Tarea en Backlog
              } @else {
                Adjuntar archivos
              }
            </h2>
            <button (click)="cancel()" class="text-xl leading-none font-bold" style="background:transparent;border:none;color:var(--neutral-400);cursor:pointer;">&times;</button>
          </div>

          <div class="p-6">
            @if (step() === 'form') {
              <form #taskForm="ngForm" (ngSubmit)="confirm()">
                <div class="flex flex-col gap-1.5 mb-4">
                  <label for="title" class="text-sm font-semibold" style="color:var(--neutral-600);">Título *</label>
                  <input
                    id="title" type="text"
                    [(ngModel)]="title" name="title" #titleField="ngModel"
                    required minlength="3" maxlength="200"
                    placeholder="Ej: Implementar login con JWT"
                    class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                    style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
                  />
                  @if (titleField.invalid && (titleField.dirty || titleField.touched)) {
                    <span class="text-xs font-medium" style="color:var(--brand-error);">Mínimo 3 caracteres</span>
                  }
                </div>

                <div class="flex flex-col gap-1.5 mb-4">
                  <label for="desc" class="text-sm font-semibold" style="color:var(--neutral-600);">Descripción</label>
                  <textarea
                    id="desc"
                    [(ngModel)]="description" name="description"
                    rows="4"
                    placeholder="Describe la tarea en detalle..."
                    class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none resize-y"
                    style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
                  ></textarea>
                </div>

                <div class="flex gap-4 mb-4">
                  <div class="flex-1 flex flex-col gap-1.5">
                    <label for="type" class="text-sm font-semibold" style="color:var(--neutral-600);">Tipo</label>
                    <select
                      id="type" name="taskType"
                      [(ngModel)]="taskType"
                      class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                      style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);">
                      @for (opt of TYPE_OPTIONS; track opt.value) {
                        <option [value]="opt.value">{{ opt.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="flex-1 flex flex-col gap-1.5">
                    <label for="priority" class="text-sm font-semibold" style="color:var(--neutral-600);">Prioridad</label>
                    <select
                      id="priority" name="priority"
                      [(ngModel)]="priority"
                      class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                      style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);">
                      @for (opt of PRIORITY_OPTIONS; track opt.value) {
                        <option [value]="opt.value">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div class="flex flex-col gap-1.5 mb-4">
                  <label class="text-sm font-semibold" style="color:var(--neutral-600);">Estimaci&oacute;n</label>
                  <div class="flex gap-2">
                    <button type="button"
                      (click)="estimationType.set('STORY_POINTS')"
                      class="flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-all"
                      [style]="estimationType() === 'STORY_POINTS' ? 'background:var(--brand-primary);color:white;' : 'background:var(--surface-card);color:var(--neutral-600);border:1.5px solid var(--neutral-200);'"
                    >Story Points</button>
                    <button type="button"
                      (click)="estimationType.set('ESTIMATED_HOURS')"
                      class="flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-all"
                      [style]="estimationType() === 'ESTIMATED_HOURS' ? 'background:var(--brand-primary);color:white;' : 'background:var(--surface-card);color:var(--neutral-600);border:1.5px solid var(--neutral-200);'"
                    >Horas Estimadas</button>
                  </div>
                </div>

                @if (estimationType() === 'STORY_POINTS') {
                  <div class="flex flex-col gap-1.5 mb-4">
                    <label for="storyPoints" class="text-sm font-semibold" style="color:var(--neutral-600);">Story Points</label>
                    <input
                      id="storyPoints" type="number" min="0" max="21" step="1"
                      [(ngModel)]="storyPoints" name="storyPoints"
                      placeholder="0"
                      class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                      style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
                    />
                  </div>
                }

                @if (estimationType() === 'ESTIMATED_HOURS') {
                  <div class="flex flex-col gap-1.5 mb-4">
                    <label for="estimatedHours" class="text-sm font-semibold" style="color:var(--neutral-600);">Horas Estimadas</label>
                    <input
                      id="estimatedHours" type="number" min="0" step="0.5"
                      [(ngModel)]="estimatedHours" name="estimatedHours"
                      placeholder="0"
                      class="w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none"
                      style="background:var(--surface-card);border:1.5px solid var(--neutral-200);color:var(--neutral-700);"
                    />
                  </div>
                }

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
                  <button type="submit" [disabled]="taskForm.invalid || isCreating()"
                    class="px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90 disabled:opacity-40"
                    style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
                    <span class="flex items-center gap-1.5">
                      {{ isCreating() ? 'Creando...' : 'Crear Tarea' }}
                    </span>
                  </button>
                </div>
              </form>
            }

            @if (step() === 'upload') {
              <div class="text-sm" style="color:var(--neutral-600);">
                <div class="flex flex-col items-center gap-2 mb-5 p-4 rounded-xl text-center" style="background:var(--brand-success-light);color:var(--brand-success);border:1px solid var(--brand-success);">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                  <div>
                    <div class="font-bold text-base">Tarea creada exitosamente</div>
                    <div class="text-xs mt-0.5 opacity-80">{{ createdTask()?.title }}</div>
                  </div>
                </div>

                <div class="flex items-center gap-2 mb-5 p-3 rounded-lg" style="background:var(--surface-50);">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--neutral-400);flex-shrink:0;">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <line x1="3" y1="9" x2="21" y2="9"/>
                    <line x1="9" y1="21" x2="9" y2="9"/>
                  </svg>
                  <span class="text-xs" style="color:var(--neutral-500);">ID: <strong style="color:var(--neutral-700);font-family:monospace;">{{ createdTask()?.id }}</strong></span>
                </div>

                <div class="border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer mb-4 hover:border-primary-300"
                  style="border-color:var(--neutral-300);background:var(--surface-50);"
                  (dragover)="$event.preventDefault()"
                  (drop)="onDrop($event)"
                  (click)="fileInput.click()">
                  <svg class="mx-auto mb-2" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--neutral-400);">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                  <p class="text-sm mb-1" style="color:var(--neutral-500);">Arrastra archivos aquí o haz clic para seleccionar</p>
                  <p class="text-xs" style="color:var(--neutral-300);">PDF, Excel, Word, PNG, JPEG, WebP, GIF — máx. 25 MB</p>
                  <input #fileInput type="file" multiple (change)="onFilesSelected($event)" style="display:none"
                    accept=".pdf,.xlsx,.docx,.png,.jpg,.jpeg,.webp,.gif" />
                </div>

                @if (uploadingFiles().length > 0) {
                  <div class="space-y-2 mb-4">
                    @for (f of uploadingFiles(); track f.name) {
                      <div class="flex items-center justify-between p-3 rounded-lg text-xs" style="background:var(--surface-50);">
                        <span class="truncate flex-1" style="color:var(--neutral-700);font-weight:500;">{{ f.name }}</span>
                        <span class="ml-2" style="color:var(--neutral-400);">{{ f.size | number }} bytes</span>
                        @if (f.status === 'uploading') {
                          <span class="ml-2 text-xs font-semibold" style="color:var(--brand-primary);">Subiendo...</span>
                        } @else if (f.status === 'done') {
                          <span class="ml-2" style="color:var(--brand-success);font-size:14px;">✓</span>
                        } @else if (f.status === 'error') {
                          <span class="ml-2 text-xs font-semibold" style="color:var(--brand-error);">Error</span>
                        }
                      </div>
                    }
                  </div>
                }

                <div class="flex items-center justify-end gap-3 mt-5">
                  <button type="button" (click)="finish()"
                    class="px-5 py-2 text-sm font-semibold rounded-lg transition-all hover:opacity-90"
                    style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
                    {{ uploadingFiles().some(f => f.status === 'uploading') ? 'Subiendo...' : 'Finalizar' }}
                  </button>
                </div>
              </div>
            }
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
export class CreateTaskDialogComponent {
  private readonly messageService = inject(MessageService);
  private readonly api = inject(ApiService);
  private readonly attachmentsService = inject(AttachmentsService);

  readonly visible = input(false);
  readonly initialValues = input<{ projectId: string }>();
  readonly onCancel = output<void>();
  readonly taskCreated = output<ProjectTask>();

  readonly step = signal<'form' | 'upload'>('form');
  readonly createdTask = signal<ProjectTask | null>(null);
  readonly title = signal('');
  readonly description = signal('');
  readonly taskType = signal<TaskType>('TASK');
  readonly priority = signal<Priority>('MEDIUM');
  readonly storyPoints = signal<number | null>(null);
  readonly estimationType = signal<'STORY_POINTS' | 'ESTIMATED_HOURS'>('STORY_POINTS');
  readonly estimatedHours = signal<number | null>(null);
  readonly error = signal('');
  readonly isCreating = signal(false);

  readonly uploadingFiles = signal<{ name: string; size: number; status: 'pending' | 'uploading' | 'done' | 'error' }[]>([]);

  readonly TYPE_OPTIONS = TYPE_OPTIONS;
  readonly PRIORITY_OPTIONS = PRIORITY_OPTIONS;

  confirm(): void {
    if (this.isCreating() || !this.initialValues()?.projectId) return;
    this.isCreating.set(true);
    this.error.set('');

    const payload = {
      projectId: this.initialValues()!.projectId,
      title: this.title(),
      description: this.description(),
      taskType: this.taskType(),
      priority: this.priority(),
      storyPoints: this.estimationType() === 'STORY_POINTS' ? this.storyPoints() : null,
      estimationType: this.estimationType(),
      estimatedHours: this.estimationType() === 'ESTIMATED_HOURS' ? this.estimatedHours() : null,
    };

    this.api.createTask(payload).subscribe({
      next: (task) => {
        this.isCreating.set(false);
        this.createdTask.set(task);
        this.step.set('upload');
      },
      error: (err) => {
        this.isCreating.set(false);
        this.error.set(err?.error?.message || err?.message || 'No se pudo crear la tarea');
        this.messageService.add({
          severity: 'error',
          summary: 'No se pudo crear la tarea',
          detail: err?.error?.message || err?.message || 'Ocurrió un error inesperado. Intenta de nuevo.',
        });
      },
    });
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const files = event.dataTransfer?.files;
    if (files) this.uploadFiles(Array.from(files));
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) this.uploadFiles(Array.from(input.files));
    input.value = '';
  }

  private uploadFiles(files: File[]): void {
    const task = this.createdTask();
    if (!task) return;

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        this.messageService.add({ severity: 'warn', summary: 'Tipo no soportado', detail: `${file.name}: formato no permitido` });
        continue;
      }
      if (file.size > 26_214_400) {
        this.messageService.add({ severity: 'warn', summary: 'Archivo muy grande', detail: `${file.name}: máximo 25 MB` });
        continue;
      }
      const entry = { name: file.name, size: file.size, status: 'uploading' as const };
      this.uploadingFiles.update(list => [...list, entry]);
      this.attachmentsService.uploadAttachment(task.id, file).subscribe({
        next: () => {
          this.uploadingFiles.update(list => list.map(f => f.name === entry.name ? { ...f, status: 'done' as const } : f));
        },
        error: () => {
          this.uploadingFiles.update(list => list.map(f => f.name === entry.name ? { ...f, status: 'error' as const } : f));
        },
      });
    }
  }

  finish(): void {
    const task = this.createdTask();
    if (task) this.taskCreated.emit(task);
    this.reset();
    this.onCancel.emit();
  }

  cancel(): void {
    this.reset();
    this.onCancel.emit();
  }

  private reset(): void {
    this.title.set('');
    this.description.set('');
    this.taskType.set('TASK');
    this.priority.set('MEDIUM');
    this.storyPoints.set(null);
    this.estimationType.set('STORY_POINTS');
    this.estimatedHours.set(null);
    this.error.set('');
    this.isCreating.set(false);
    this.step.set('form');
    this.createdTask.set(null);
    this.uploadingFiles.set([]);
  }
}
