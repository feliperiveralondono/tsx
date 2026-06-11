import { Component, signal, inject, computed, output, DestroyRef, input, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe, NgClass } from '@angular/common';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { SliderModule } from 'primeng/slider';
import { CheckboxModule } from 'primeng/checkbox';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { ChipModule } from 'primeng/chip';
import { MessageModule } from 'primeng/message';
import { FieldsetModule } from 'primeng/fieldset';
import { AvatarModule } from 'primeng/avatar';
import { Editor } from 'primeng/editor';
import type { Priority, ProjectTask, Sprint, ProjectMember, Project, TaskType } from '../../../core/types/domain.types';
import { MOCK_PROJECTS, MOCK_SPRINTS, MOCK_MEMBERS, MOCK_USERS_LIST, filterByTenant } from '../../../core/mocks/mock-data';
import { PriorityBadgeComponent } from '../priority-badge/priority-badge.component';
import { AuthService } from '../../../core/services/auth.service';

export interface CreateTaskPayload {
  projectId: string;
  sprintId?: string;
  title: string;
  description: string;
  taskType: TaskType;
  priority: Priority;
  assigneeId?: string;
  storyPoints?: number | null;
  labels: string[];
  startDate?: string | null;
  dueDate?: string | null;
  parentTaskId?: string | null;
  externalTicketId?: string | null;
}

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [
    ReactiveFormsModule, FormsModule, DatePipe, NgClass,
    SelectModule, SelectButtonModule, InputTextModule, InputNumberModule,
    DatePickerModule, SliderModule, CheckboxModule, TagModule,
    ButtonModule, ChipModule, MessageModule, FieldsetModule, AvatarModule,
    PriorityBadgeComponent, Editor,
  ],
  template: `
    <form [formGroup]="taskForm" (ngSubmit)="onSubmit()">
      <!-- Section 1: Basic -->
      <p-fieldset legend="Información Básica" [toggleable]="false">
        <div class="form-row">
          <div class="field">
            <label>Tipo</label>
            <p-selectButton
              [options]="TYPE_OPTIONS"
              formControlName="taskType"
              optionLabel="label"
              optionValue="value"
            />
          </div>
        </div>

        <div class="field">
          <label for="title">Título *</label>
          <input
            id="title"
            pInputText
            type="text"
            formControlName="title"
            placeholder="Ej: Implementar login con JWT"
            class="w-full"
          />
          @if (taskForm.get('title')?.invalid && taskForm.get('title')?.touched) {
            <p-message severity="error" text="Título requerido (máx 200 caracteres)" />
          }
        </div>

        <div class="field">
          <label for="desc">Descripción</label>
          <p-editor
            formControlName="description"
            [modules]="editorModules"
            [style]="{'height':'220px'}"
            placeholder="Describe la tarea en detalle…"
          />
        </div>
      </p-fieldset>

      <!-- Section 1.5: Dates -->
      <p-fieldset legend="Fechas" [toggleable]="true" [collapsed]="false">
        <div class="form-row">
          <div class="field flex-1">
            <label>Fecha de inicio</label>
            <p-datepicker
              formControlName="startDate"
              [showIcon]="true"
              [iconDisplay]="'input'"
              placeholder="dd/mm/aaaa"
              class="w-full"
            />
          </div>
          <div class="field flex-1">
            <label>Fecha de vencimiento</label>
            <p-datepicker
              formControlName="dueDate"
              [showIcon]="true"
              [iconDisplay]="'input'"
              placeholder="dd/mm/aaaa"
              class="w-full"
            />
          </div>
        </div>
      </p-fieldset>

      <!-- Section 2: Classification -->
      <p-fieldset legend="Clasificación" [toggleable]="true" [collapsed]="true">
        <div class="form-row">
          <div class="field flex-1">
            <label>Prioridad</label>
            <p-select
              [options]="PRIORITY_OPTIONS"
              formControlName="priority"
              optionLabel="label"
              optionValue="value"
              class="w-full"
            >
              <ng-template pTemplate="selectedItem" let-p>
                <app-priority-badge [priority]="p" />
              </ng-template>
              <ng-template pTemplate="item" let-p>
                <app-priority-badge [priority]="p" />
              </ng-template>
            </p-select>
          </div>

          @if (showStoryPoints()) {
            <div class="field flex-1">
              <label>Story Points: {{ taskForm.get('storyPoints')?.value ?? 0 }}</label>
              <p-slider formControlName="storyPoints" [min]="0" [max]="21" [step]="1" />
              <p-inputNumber formControlName="storyPoints" [min]="0" [max]="21" class="mt-2" />
            </div>
          }
        </div>

        <div class="field">
          <label>Etiquetas</label>
          <div class="tags-area">
            @for (label of labels(); track label) {
              <p-chip [label]="label" (onRemove)="removeLabel(label)" [removable]="true" />
            }
            <input
              pInputText
              type="text"
              placeholder="Añadir etiqueta…"
              (keydown.enter)="addLabel($event)"
              class="tag-input"
            />
          </div>
        </div>

      </p-fieldset>

      <!-- Section 3: Assignment -->
      <p-fieldset legend="Asignación" [toggleable]="true" [collapsed]="true">
        <div class="form-row">
          <div class="field flex-1">
            <label>Proyecto</label>
            <p-select
              [options]="projectOptions()"
              formControlName="projectId"
              optionLabel="name"
              optionValue="id"
              placeholder="Seleccionar proyecto"
              class="w-full"
              (onChange)="onProjectChange($event.value)"
            />
          </div>

          @if (taskForm.get('projectId')?.value) {
            <div class="field flex-1">
              <label>Sprint</label>
              <p-select
                [options]="sprintOptions()"
                formControlName="sprintId"
                optionLabel="name"
                optionValue="id"
                placeholder="Backlog (sin sprint)"
                [showClear]="true"
                class="w-full"
              />
              <p-message severity="info" text="Sin sprint → irá al Backlog" />
            </div>
          }
        </div>

        @if (taskForm.get('projectId')?.value) {
          <div class="form-row">
            <div class="field flex-1">
              <label>Asignado a</label>
              <p-select
                [options]="memberOptions()"
                formControlName="assigneeId"
                optionLabel="label"
                optionValue="value"
                placeholder="Sin asignar"
                [showClear]="true"
                class="w-full"
              >
                <ng-template pTemplate="item" let-m>
                  <div class="member-option">
                    <p-avatar [label]="m.label[0]" size="normal" />
                    <span>{{ m.label }}</span>
                  </div>
                </ng-template>
              </p-select>
            </div>

            <div class="field flex-1">
              <label>Tarea padre</label>
              <p-select
                [options]="parentTaskOptions()"
                formControlName="parentTaskId"
                optionLabel="title"
                optionValue="id"
                placeholder="Ninguna (tarea raíz)"
                [showClear]="true"
                class="w-full"
              />
            </div>
          </div>
        }
      </p-fieldset>

      <!-- Section 4: HelpDesk -->
      <p-fieldset legend="HelpDesk" [toggleable]="true" [collapsed]="true">
        <div class="form-row">
          <div class="field flex-1">
            <label for="ticket">ID de Ticket Externo</label>
            <input
              id="ticket"
              pInputText
              type="text"
              formControlName="externalTicketId"
              placeholder="Ej: TICKET-456"
              class="w-full"
            />
          </div>
          <div class="field flex-1" style="justify-content:center;">
            <p-checkbox
              formControlName="isFromHelpDesk"
              [binary]="true"
              inputId="isHelpDesk"
            />
            <label for="isHelpDesk" class="ml-2">Proviene de ticket de soporte</label>
          </div>
        </div>
      </p-fieldset>

      <!-- Actions -->
      @if (!hideActions()) {
        <div class="form-actions">
          @if (showCancel()) {
            <button pButton label="Cancelar" severity="secondary" type="button" (click)="formCancel.emit()"></button>
          }
          <button pButton label="Guardar" icon="pi pi-check" type="submit" [disabled]="taskForm.invalid"></button>
        </div>
      }
    </form>
  `,
  styles: [`
    .form-row { display: flex; gap: 1rem; margin-bottom: 0.75rem; }
    .field { display: flex; flex-direction: column; gap: 0.375rem; }
    .field label { font-size: 0.8125rem; font-weight: 600; color: #565557; }
    .flex-1 { flex: 1; }
    .w-full { width: 100%; }
    .tags-area { display: flex; align-items: center; gap: 0.375rem; flex-wrap: wrap; }
    .tag-input { border: none; outline: none; font-size: 0.8125rem; min-width: 120px; }
    .mt-2 { margin-top: 0.5rem; }
    .member-option { display: flex; align-items: center; gap: 0.5rem; }
    .form-actions { display: flex; gap: 0.75rem; justify-content: flex-end; margin-top: 1rem; }
    .ml-2 { margin-left: 0.5rem; }
    ::ng-deep .ql-color .ql-picker-options,
    ::ng-deep .ql-background .ql-picker-options { width: 160px !important; display: flex !important; flex-wrap: wrap !important; padding: 4px !important; }
    ::ng-deep .ql-color .ql-picker-item,
    ::ng-deep .ql-background .ql-picker-item { width: 18px !important; height: 18px !important; margin: 2px !important; border-radius: 3px !important; border: 1px solid var(--c-border) !important; flex-shrink: 0 !important; }
    ::ng-deep .p-editor-container { border: 1px solid var(--c-border); border-radius: var(--radius-sm); overflow: hidden; }
    ::ng-deep .p-editor-toolbar { background: var(--c-bg) !important; border-bottom: 1px solid var(--c-border) !important; border-radius: 0 !important; padding: 6px 8px !important; }
    ::ng-deep .p-editor-toolbar button { color: var(--c-text) !important; opacity: 0.7; }
    ::ng-deep .p-editor-toolbar button:hover { opacity: 1; }
    ::ng-deep .p-editor-toolbar .ql-active { color: var(--c-primary) !important; opacity: 1; }
    ::ng-deep .p-editor-toolbar .ql-picker-label { color: var(--c-text) !important; opacity: 0.7; }
    ::ng-deep .p-editor-toolbar .ql-picker-label:hover { opacity: 1; }
    ::ng-deep .p-editor-toolbar .ql-picker-options { background: var(--c-surface) !important; border: 1px solid var(--c-border) !important; border-radius: 6px !important; box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important; }
    ::ng-deep .p-editor-content { background: var(--c-surface) !important; }
    ::ng-deep .p-editor-content .ql-editor { padding: 14px 16px !important; font-family: var(--font-body); font-size: 14px; line-height: 1.7; color: var(--c-text); min-height: 220px; }
    ::ng-deep .p-editor-content .ql-editor::before { color: var(--c-muted) !important; opacity: 0.6; font-style: normal !important; left: 16px !important; }
  `]
})
export class TaskFormComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);

  readonly editorModules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      ['blockquote', 'code-block'],
      ['link'],
      ['clean']
    ]
  };

  readonly initialValues = input<Partial<CreateTaskPayload>>({});
  readonly showCancel = input(false);
  readonly hideActions = input(false);
  readonly formSubmit = output<CreateTaskPayload>();
  readonly formCancel = output<void>();

  readonly TYPE_OPTIONS = [
    { label: 'Tarea', value: 'TASK' as TaskType },
    { label: 'Historia', value: 'USER_STORY' as TaskType },
    { label: 'Bug', value: 'BUG' as TaskType },
    { label: 'Spike', value: 'SPIKE' as TaskType },
  ];

  readonly PRIORITY_OPTIONS = [
    { label: 'Baja', value: 'LOW' as Priority },
    { label: 'Media', value: 'MEDIUM' as Priority },
    { label: 'Alta', value: 'HIGH' as Priority },
    { label: 'Crítica', value: 'CRITICAL' as Priority },
  ];

  readonly taskForm = new FormGroup({
    taskType: new FormControl<TaskType>('TASK', { nonNullable: true }),
    title: new FormControl('', { validators: [Validators.required, Validators.maxLength(200)], nonNullable: true }),
    description: new FormControl('', { validators: [Validators.maxLength(2000)], nonNullable: true }),
    priority: new FormControl<Priority>('MEDIUM', { nonNullable: true }),
    storyPoints: new FormControl<number | null>(null),
    labels: new FormControl<string[]>([], { nonNullable: true }),
    startDate: new FormControl<Date | null>(null),
    dueDate: new FormControl<Date | null>(null),
    projectId: new FormControl<string | null>(null),
    sprintId: new FormControl<string | null>(null),
    parentTaskId: new FormControl<string | null>(null),
    assigneeId: new FormControl<string | null>(null),
    externalTicketId: new FormControl<string | null>(null),
    isFromHelpDesk: new FormControl(false, { nonNullable: true }),
  });

  readonly labels = signal<string[]>([]);

  readonly showStoryPoints = computed(() =>
    this.taskForm.get('taskType')?.value === 'USER_STORY',
  );

  readonly projectOptions = computed(() => {
    const tenantId = this.auth.currentUser()?.tenantId;
    return filterByTenant(MOCK_PROJECTS, tenantId).filter(p => p.status !== 'ARCHIVED');
  });

  readonly sprintOptions = computed(() => {
    const pid = this.taskForm.get('projectId')?.value;
    if (!pid) return [];
    return MOCK_SPRINTS.filter(s => s.projectId === pid && (s.status === 'ACTIVE' || s.status === 'PLANNING'));
  });

  readonly memberOptions = computed(() => {
    const pid = this.taskForm.get('projectId')?.value;
    if (!pid) return [];
    const memberIds = MOCK_MEMBERS.filter(m => m.projectId === pid).map(m => m.userId);
    return memberIds.map(id => {
      const user = MOCK_USERS_LIST.find(u => u.userId === id);
      return { label: user?.fullName ?? id, value: id };
    });
  });

  readonly parentTaskOptions = computed(() => {
    const pid = this.taskForm.get('projectId')?.value;
    if (!pid) return [];
    return MOCK_SPRINTS.filter(s => s.projectId === pid && s.status === 'ACTIVE')
      .flatMap(s => []);
  });

  ngOnInit(): void {
    const vals = this.initialValues();
    if (vals.title) {
      this.taskForm.patchValue({
        taskType: vals.taskType,
        title: vals.title,
        description: vals.description,
        priority: vals.priority,
        storyPoints: vals.storyPoints,
        projectId: vals.projectId,
        sprintId: vals.sprintId,
        parentTaskId: vals.parentTaskId,
        assigneeId: vals.assigneeId,
        externalTicketId: vals.externalTicketId,
        startDate: vals.startDate ? new Date(vals.startDate) : null,
        dueDate: vals.dueDate ? new Date(vals.dueDate) : null,
      });
    }
    if (vals.labels) this.labels.set(vals.labels);
  }

  addLabel(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.trim();
    if (value && !this.labels().includes(value)) {
      this.labels.update(l => [...l, value]);
    }
    input.value = '';
  }

  removeLabel(label: string): void {
    this.labels.update(l => l.filter(x => x !== label));
  }

  onProjectChange(projectId: string | null): void {
    if (!projectId) {
      this.taskForm.patchValue({ sprintId: null, assigneeId: null, parentTaskId: null });
    }
  }

  onSubmit(): void {
    if (this.taskForm.invalid) return;
    const raw = this.taskForm.getRawValue();
    this.formSubmit.emit({
      projectId: raw.projectId ?? '',
      sprintId: raw.sprintId ?? undefined,
      title: raw.title,
      description: raw.description,
      taskType: raw.taskType,
      priority: raw.priority,
      assigneeId: raw.assigneeId ?? undefined,
      storyPoints: raw.storyPoints,
      labels: this.labels(),
      startDate: raw.startDate?.toISOString() ?? null,
      dueDate: raw.dueDate?.toISOString() ?? null,
      parentTaskId: raw.parentTaskId ?? null,
      externalTicketId: raw.externalTicketId ?? null,
    });
  }
}
