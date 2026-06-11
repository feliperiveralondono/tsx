import { Component, OnInit, inject, signal, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';

interface SlaInfo {
  priority: string;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  deadline: string;
}

interface CreatedTicket {
  id: number;
  title: string;
  description: string;
  priority: string;
  status: string;
  assignedTo: string | null;
  createdBy: string;
  source: string;
  sla: SlaInfo;
  createdAt: string;
}

@Component({
  selector: 'app-create-ticket',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <!-- Success Modal -->
    @if (showSuccessModal()) {
    <div class="modal-overlay">
      <div class="modal-card">
        <div class="modal-check">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#4CAF51" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 13l4 4L19 7"/>
          </svg>
        </div>
        <h2 class="modal-title">Ticket Creado</h2>
        <p class="modal-subtitle">Tu solicitud ha sido registrada exitosamente</p>
        <div class="modal-details">
          <div class="detail-row">
            <span class="detail-label">ID Ticket</span>
            <span class="detail-value" style="color:var(--brand-primary);font-weight:600;">#{{ ticketData()?.id }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Asunto</span>
            <span class="detail-value">{{ ticketData()?.title }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Prioridad</span>
            <span class="detail-value" [style.color]="priorityColor(ticketData()?.priority || '')">{{ priorityLabel(ticketData()?.priority || '') }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Asignado a</span>
            <span class="detail-value">{{ ticketData()?.assignedTo || 'Pendiente' }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Fecha estimada</span>
            <span class="detail-value" style="color:var(--brand-primary);">{{ formatDeadline(ticketData()?.sla?.deadline) }}</span>
          </div>
        </div>
        <button class="btn-accept" (click)="goBack()">Aceptar</button>
      </div>
    </div>
    }

    <!-- Error Modal -->
    @if (error()) {
    <div class="modal-overlay">
      <div class="modal-card">
        <div class="modal-check" style="background:var(--brand-error-light);">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--brand-error)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"/>
          </svg>
        </div>
        <h2 class="modal-title">Error</h2>
        <p class="modal-subtitle" style="color:var(--brand-error);">{{ error() }}</p>
        <button class="btn-accept" style="background:var(--brand-error);" (click)="error.set(null)">Intentar de nuevo</button>
      </div>
    </div>
    }

    <!-- Main Form -->
    <div class="page-container">
      <div class="form-card">
        <div class="form-header">
          <div class="header-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8454D1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
          </div>
          <h1 class="header-title">Crear Ticket</h1>
          <p class="header-subtitle">Reporta un problema o solicita ayuda</p>
        </div>

        @if (auth.user(); as user) {
        <div class="user-badge">
          <div class="user-avatar">{{ user.username.charAt(0).toUpperCase() }}</div>
          <div>
            <div class="user-name">{{ user.username }}</div>
            <div class="user-tenant">{{ auth.userTenant() }}</div>
          </div>
        </div>
        }

        <form #ticketForm="ngForm" class="form-body">
          <!-- Asunto -->
          <div class="form-group">
            <label class="field-label">Asunto <span class="required">*</span></label>
            <input
              [(ngModel)]="subject" name="subject" #subjectModel="ngModel"
              required minlength="5"
              class="field-input"
              [class.field-focused]="subjectFocused"
              (focus)="subjectFocused = true"
              (blur)="subjectFocused = false"
              placeholder="Ej: Problema con el inicio de sesión">
            @if (subjectModel.invalid && subjectModel.touched) {
            <div class="field-error">El asunto debe tener al menos 5 caracteres</div>
            }
          </div>

          <!-- Involucrado / Categoria -->
          <div class="form-group">
            <label class="field-label">Involucrado / Categoría <span class="required">*</span></label>
            <input
              [(ngModel)]="category" name="category" #categoryModel="ngModel"
              required
              class="field-input"
              [class.field-focused]="categoryFocused"
              (focus)="categoryFocused = true"
              (blur)="categoryFocused = false"
              placeholder="Ej: Soporte Técnico, Facturación, RH">
            @if (categoryModel.invalid && categoryModel.touched) {
            <div class="field-error">Este campo es obligatorio</div>
            }
          </div>

          <!-- Prioridad -->
          <div class="form-group">
            <label class="field-label">Prioridad <span class="required">*</span></label>
            <div class="select-wrapper" [class.select-focused]="priorityFocused">
              <select
                [(ngModel)]="priority" name="priority" #priorityModel="ngModel"
                required
                class="field-select"
                (focus)="priorityFocused = true"
                (blur)="priorityFocused = false">
                <option value="" disabled>Selecciona una prioridad</option>
                <option value="LOW">Baja</option>
                <option value="MEDIUM">Media</option>
                <option value="HIGH">Alta</option>
                <option value="CRITICAL">Urgente</option>
              </select>
              <svg class="select-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#565557" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
            @if (priorityModel.invalid && priorityModel.touched) {
            <div class="field-error">Selecciona una prioridad</div>
            }
          </div>

          <!-- Descripcion -->
          <div class="form-group">
            <label class="field-label">Descripción <span class="required">*</span></label>
            <div class="rich-editor-wrapper" [class.editor-focused]="editorFocused">
              <div class="editor-toolbar">
                <button type="button" class="toolbar-btn" (click)="execCmd('bold')" title="Negrita">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M15.6 10.79c.97-.67 1.65-1.77 1.65-2.79 0-2.26-1.75-4-4-4H7v14h7.04c2.09 0 3.71-1.7 3.71-3.79 0-1.52-.86-2.82-2.15-3.42zM10 6.5h3c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-3v-3zm3.5 9H10v-3h3.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5z"/></svg>
                </button>
                <button type="button" class="toolbar-btn" (click)="execCmd('italic')" title="Cursiva">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4z"/></svg>
                </button>
                <button type="button" class="toolbar-btn" (click)="execCmd('underline')" title="Subrayado">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17c3.31 0 6-2.69 6-6V3h-2.5v8c0 1.93-1.57 3.5-3.5 3.5S8.5 12.93 8.5 11V3H6v8c0 3.31 2.69 6 6 6zm-7 2v2h14v-2H5z"/></svg>
                </button>
                <span class="toolbar-divider"></span>
                <button type="button" class="toolbar-btn" (click)="execCmd('insertUnorderedList')" title="Lista">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>
                </button>
                <button type="button" class="toolbar-btn" (click)="execCmd('insertOrderedList')" title="Lista numerada">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M2 17h2v.5H3v1h1v.5H2v1h3v-4H2v1zm1-9h1V4H2v1h1v3zm-1 3h1.8L2 13.1v.9h3v-1H3.2L5 10.9V10H2v1zm5-6v2h14V5H7zm0 14h14v-2H7v2zm0-6h14v-2H7v2z"/></svg>
                </button>
              </div>
              <div
                #editorRef
                class="editor-content"
                contenteditable="true"
                (focus)="editorFocused = true"
                (blur)="onEditorBlur()"
                (input)="onEditorInput()"
                placeholder="Describe tu problema en detalle...">
              </div>
            </div>
          </div>

          <!-- Drag & Drop -->
          <div class="form-group">
            <label class="field-label">Archivos adjuntos</label>
            <div
              class="dropzone"
              [class.dropzone-dragover]="isDragging()"
              (dragenter)="onDragEnter($event)"
              (dragover)="onDragOver($event)"
              (dragleave)="onDragLeave($event)"
              (drop)="onDrop($event)">
              <input
                #fileInput
                type="file"
                multiple
                accept="image/*,video/*,audio/*,application/pdf"
                (change)="onFilesSelected($event)"
                class="hidden-input">
              <div class="dropzone-content">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#8454D1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <p class="dropzone-text">Arrastra y suelta tus archivos aquí</p>
                <p class="dropzone-hint">o <span class="dropzone-link" (click)="fileInput.click()">selecciona desde tu equipo</span></p>
                <p class="dropzone-limit">Multimedia hasta 2MB por archivo</p>
              </div>
            </div>
            @if (selectedFiles().length > 0) {
            <div class="file-list">
              @for (f of selectedFiles(); track f.name) {
              <div class="file-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8454D1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                <span class="file-name">{{ f.name }}</span>
                <span class="file-size">{{ formatFileSize(f.size) }}</span>
                <button type="button" class="file-remove" (click)="removeFile(f)">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ED646F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
              }
            </div>
            }
          </div>
        </form>

        <!-- Actions -->
        <div class="form-actions">
          <button class="btn btn-outline" (click)="goBack()">Cancelar</button>
          <button
            class="btn btn-primary"
            [disabled]="!isFormValid()"
            (click)="submit()">
            @if (loading()) {
            <span class="spinner"></span>
            } @else {
            Enviar Ticket
            }
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .form-card {
      width: 100%;
      max-width: 640px;
      background: var(--surface-card);
      border-radius: var(--radius-2xl);
      padding: 40px 44px;
      box-shadow: var(--shadow-card);
    }
    .form-header {
      text-align: center;
      margin-bottom: 28px;
    }
    .header-icon {
      width: 52px;
      height: 52px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 12px;
      background: var(--brand-primary-light);
    }
    .header-title {
      font-size: 22px;
      font-weight: 700;
      color: var(--neutral-700);
      margin: 0 0 4px;
    }
    .header-subtitle {
      font-size: 13px;
      color: var(--neutral-500);
      margin: 0;
      font-weight: 400;
    }
    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--brand-primary);
      color: #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 600;
    }
    .user-name {
      font-size: 12px;
      font-weight: 600;
      color: var(--neutral-700);
    }
    .user-tenant {
      font-size: 11px;
      color: var(--neutral-500);
    }
    .form-body {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .form-group {
      display: flex;
      flex-direction: column;
    }
    .required {
      color: var(--brand-error);
    }
    .select-wrapper {
      position: relative;
    }
    .select-wrapper select {
      width: 100%;
      padding: 11px 38px 11px 14px;
      border: 1.5px solid var(--neutral-200);
      border-radius: var(--radius-lg);
      font-size: var(--text-base);
      font-family: var(--font-primary);
      color: var(--neutral-700);
      background: var(--surface-card);
      outline: none;
      appearance: none;
      -webkit-appearance: none;
      -moz-appearance: none;
      cursor: pointer;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .select-wrapper.select-focused select {
      border-color: var(--brand-accent);
      box-shadow: 0 0 0 3px var(--brand-accent-light);
    }
    .select-arrow {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      pointer-events: none;
    }
    .rich-editor-wrapper {
      border: 1.5px solid var(--neutral-200);
      border-radius: var(--radius-lg);
      overflow: hidden;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .rich-editor-wrapper.editor-focused {
      border-color: var(--brand-accent);
      box-shadow: 0 0 0 3px var(--brand-accent-light);
    }
    .editor-toolbar {
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 6px 8px;
      background: #FAFAFA;
      border-bottom: 1px solid var(--neutral-200);
      flex-wrap: wrap;
    }
    .toolbar-btn {
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: transparent;
      border-radius: 6px;
      cursor: pointer;
      color: var(--neutral-600);
      transition: background 0.15s;
    }
    .toolbar-btn:hover {
      background: #E8E8E8;
    }
    .toolbar-divider {
      width: 1px;
      height: 18px;
      background: var(--neutral-200);
      margin: 0 4px;
    }
    .editor-content {
      min-height: 130px;
      max-height: 280px;
      padding: 12px 14px;
      font-size: var(--text-base);
      font-family: var(--font-primary);
      color: var(--neutral-700);
      outline: none;
      overflow-y: auto;
      line-height: 1.6;
    }
    .editor-content:empty:before {
      content: attr(placeholder);
      color: var(--neutral-400);
      pointer-events: none;
    }
    .dropzone {
      border: 1.5px dashed var(--neutral-300);
      border-radius: var(--radius-xl);
      padding: 28px 20px;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.2s, background 0.2s;
      background: #FAFAFE;
    }
    .dropzone:hover {
      border-color: var(--brand-primary);
      background: #F5F0FF;
    }
    .dropzone.dropzone-dragover {
      border-color: var(--brand-primary);
      background: #F0EBFF;
    }
    .hidden-input {
      display: none;
    }
    .dropzone-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .dropzone-text {
      font-size: 13px;
      font-weight: 500;
      color: var(--neutral-600);
      margin: 0;
    }
    .dropzone-hint {
      font-size: 12px;
      color: var(--neutral-500);
      margin: 0;
    }
    .dropzone-link {
      color: var(--brand-primary);
      font-weight: 600;
      cursor: pointer;
      text-decoration: underline;
    }
    .dropzone-limit {
      font-size: 11px;
      color: var(--neutral-400);
      margin: 0;
    }
    .file-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 10px;
    }
    .file-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: var(--brand-primary-light);
      border-radius: var(--radius-md);
      border: 1px solid #EDE9F7;
    }
    .file-name {
      flex: 1;
      font-size: 12px;
      font-weight: 500;
      color: var(--neutral-700);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .file-size {
      font-size: 11px;
      color: var(--neutral-500);
      flex-shrink: 0;
    }
    .file-remove {
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: transparent;
      cursor: pointer;
      border-radius: 4px;
      flex-shrink: 0;
    }
    .file-remove:hover {
      background: var(--brand-error-light);
    }
    .form-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 28px;
      gap: 12px;
    }
    .spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: #FFFFFF;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* Modal */
    .modal-check {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
      background: var(--brand-success-light);
    }
    .modal-title {
      font-size: 20px;
      font-weight: 700;
      color: var(--neutral-700);
      margin: 0 0 4px;
    }
    .modal-subtitle {
      font-size: 13px;
      color: var(--neutral-500);
      margin: 0 0 20px;
      font-weight: 400;
    }
    .modal-details {
      text-align: left;
      padding: 16px 18px;
      background: var(--brand-primary-light);
      border-radius: var(--radius-xl);
      margin-bottom: 22px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .detail-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--neutral-500);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .detail-value {
      font-size: 13px;
      font-weight: 500;
      color: var(--neutral-700);
    }
    .btn-accept {
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: var(--radius-lg);
      background: var(--brand-primary);
      color: #FFFFFF;
      font-size: 15px;
      font-weight: 600;
      font-family: var(--font-primary);
      cursor: pointer;
      transition: opacity 0.2s;
    }
    .btn-accept:hover {
      opacity: 0.9;
    }
  `]
})
export class CreateTicketComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  auth = inject(AuthService);

  @ViewChild('editorRef') editorRef!: ElementRef<HTMLElement>;

  subject = '';
  category = '';
  priority = '';
  description = '';
  selectedFiles = signal<File[]>([]);

  subjectFocused = false;
  categoryFocused = false;
  priorityFocused = false;
  editorFocused = false;
  isDragging = signal(false);

  loading = signal(false);
  error = signal<string | null>(null);
  showSuccessModal = signal(false);
  ticketData = signal<CreatedTicket | null>(null);

  ngOnInit(): void {
    const user = this.auth.user();
    if (user?.username && !this.category) {
      this.category = user.username.split('@')[0];
    }
  }

  isFormValid(): boolean {
    return (
      this.subject.trim().length >= 5 &&
      this.category.trim().length > 0 &&
      this.priority.length > 0 &&
      this.getDescriptionText().trim().length > 0
    );
  }

  execCmd(command: string): void {
    document.execCommand(command, false);
    this.editorRef?.nativeElement.focus();
  }

  onEditorBlur(): void {
    this.editorFocused = false;
    this.onEditorInput();
  }

  onEditorInput(): void {
    const el = this.editorRef?.nativeElement;
    if (el) {
      this.description = el.innerHTML;
    }
  }

  getDescriptionText(): string {
    const el = this.editorRef?.nativeElement;
    if (!el) return this.description;
    return el.textContent || el.innerText || '';
  }

  onDragEnter(e: DragEvent): void {
    e.preventDefault();
    e.stopPropagation();
    this.isDragging.set(true);
  }

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    e.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(e: DragEvent): void {
    e.preventDefault();
    e.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    e.stopPropagation();
    this.isDragging.set(false);
    const files = e.dataTransfer?.files;
    if (files) {
      this.processFiles(Array.from(files));
    }
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.processFiles(Array.from(input.files));
    }
    input.value = '';
  }

  processFiles(files: File[]): void {
    const maxSize = 2 * 1024 * 1024;
    const valid = files.filter(f => f.size <= maxSize);
    if (valid.length !== files.length) {
      const skipped = files.length - valid.length;
      alert(`${skipped} archivo(s) superan el límite de 2MB y no fueron agregados.`);
    }
    this.selectedFiles.update(list => {
      const existing = new Set(list.map(f => f.name));
      const newFiles = valid.filter(f => !existing.has(f.name));
      return [...list, ...newFiles];
    });
  }

  removeFile(file: File): void {
    this.selectedFiles.update(list => list.filter(f => f !== file));
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  submit(): void {
    if (!this.isFormValid()) return;

    this.loading.set(true);
    this.error.set(null);

    const user = this.auth.user();
    const name = user?.username?.split('@')[0] || this.category;
    const email = user?.username || this.category;

    this.http.post<CreatedTicket>('/api/public/tickets', {
      name: name,
      email: email,
      title: this.subject,
      description: this.description,
      priority: this.priority
    }).subscribe({
      next: (resp) => {
        this.ticketData.set(resp);
        this.showSuccessModal.set(true);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.detail || 'Error al crear el ticket. Intenta de nuevo.');
      }
    });
  }

  goBack(): void {
    const user = this.auth.user();
    if (user?.roles?.includes('AGENTE')) {
      this.router.navigate(['/admin/my-tickets']);
    } else if (user) {
      this.router.navigate(['/mis-tickets']);
    } else {
      this.router.navigate(['/']);
    }
  }

  priorityLabel(p: string): string {
    const map: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', CRITICAL: 'Urgente' };
    return map[p] || p;
  }

  priorityColor(p: string): string {
    const map: Record<string, string> = { LOW: '#8B8799', MEDIUM: '#FFD700', HIGH: '#FF8C00', CRITICAL: '#ED646F' };
    return map[p] || '#8B8799';
  }

  formatDeadline(iso: string | undefined): string {
    if (!iso) return 'No disponible';
    return new Date(iso).toLocaleDateString('es-MX', {
      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }
}
