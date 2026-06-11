import { Component, inject, input, signal, computed, HostListener } from '@angular/core';
import { NgClass } from '@angular/common';
import { FileUploadModule } from 'primeng/fileupload';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { MessageModule } from 'primeng/message';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { interval, Subscription } from 'rxjs';
import { takeWhile, finalize } from 'rxjs/operators';
import type { TaskAttachment } from '../../../core/types/domain.types';
import { AuthService } from '../../../core/services/auth.service';
import { permissions } from '../../../core/utils/permissions';
import { AttachmentsService, type UploadingFile } from '../../../core/services/attachments.service';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { AttachmentItemComponent } from '../attachment-item/attachment-item.component';

@Component({
  selector: 'app-attachments-panel',
  standalone: true,
  imports: [NgClass, FileUploadModule, ButtonModule, ProgressBarModule, MessageModule, ToastModule, EmptyStateComponent, AttachmentItemComponent],
  providers: [MessageService],
  template: `
    <div class="attachments-panel">
      <div class="panel-header">
        <h3>Adjuntos</h3>
        <span class="att-count">{{ activeCount() }}/10</span>
      </div>

      @if (!canUpload()) {
        <p-message severity="warn" text="Sin permiso para subir archivos" />
      } @else if (isAtLimit()) {
        <p-message severity="warn" text="Límite de 10 adjuntos alcanzado" />
      }

      <div
        class="drop-zone"
        [class.disabled]="isAtLimit() || !canUpload()"
        [class.dragging]="isDragging()"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
      >
        <i class="pi pi-cloud-upload upload-icon"></i>
        <p>Arrastra archivos aquí o</p>
        <button pButton label="Selecciona archivo" size="small" (click)="fileInput.click()" />
        <input
          #fileInput
          type="file"
          [accept]="ACCEPTED_FORMATS"
          multiple
          style="display:none"
          (change)="onFilesSelected($event.target.files!)"
        />
        <p class="hint">Máx. 25 MB por archivo · Máximo 10 adjuntos</p>
      </div>

      @if (uploadingFiles().length > 0) {
        <div class="uploads">
          @for (uf of uploadingFiles(); track uf.file.name) {
            <div class="upload-item">
              <div class="upload-info">
                <i [class]="getMimeIcon(uf.file.type)"></i>
                <span class="upload-name">{{ uf.file.name }}</span>
                <span class="upload-size">{{ formatSize(uf.file.size) }}</span>
              </div>
              <p-progressBar [value]="uf.progress" [class.error]="uf.status === 'error'" />
              @if (uf.status === 'error') {
                <div class="upload-error">
                  <p-message severity="error" [text]="uf.errorMessage ?? 'Error al subir'" />
                  <button pButton label="Reintentar" size="small" (click)="retryUpload(uf)" />
                </div>
              }
            </div>
          }
        </div>
      }

      <div class="attachments-list">
        @for (att of attachments().filter(a => !a.deletedAt); track att.id) {
          <app-attachment-item
            [attachment]="att"
            (onDownload)="downloadAttachment(att)"
            (onDelete)="deleteAttachment(att)"
          />
        }
        @if (activeCount() === 0 && !isLoading()) {
          <app-empty-state icon="pi pi-paperclip" title="Sin adjuntos" />
        }
      </div>
    </div>

    <p-toast />
  `,
  styles: [`
    .attachments-panel { display: flex; flex-direction: column; gap: 1rem; }
    .panel-header { display: flex; align-items: center; justify-content: space-between; }
    .panel-header h3 { margin: 0; font-size: 1rem; font-weight: 600; }
    .att-count { font-size: 0.8125rem; color: #8e8e93; }
    .drop-zone { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.5rem; border: 2px dashed #d1d5db; border-radius: 12px; text-align: center; transition: border-color 0.2s, background 0.2s; cursor: pointer; }
    .drop-zone.dragging { border-color: #8454D1; background: #f3eeff; }
    .drop-zone.disabled { opacity: 0.5; cursor: not-allowed; }
    .upload-icon { font-size: 2rem; color: #8454D1; }
    .hint { font-size: 0.75rem; color: #9ca3af; }
    .uploads { display: flex; flex-direction: column; gap: 0.5rem; }
    .upload-item { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.5rem; background: #f9f9fb; border-radius: 8px; }
    .upload-info { display: flex; align-items: center; gap: 0.5rem; font-size: 0.8125rem; }
    .upload-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .upload-size { color: #8e8e93; }
    .upload-error { display: flex; align-items: center; gap: 0.5rem; }
    .attachments-list { display: flex; flex-direction: column; gap: 0.375rem; }
    ::ng-deep .p-progressbar.error .p-progressbar-value { background: #dc2626; }
  `]
})
export class AttachmentsPanelComponent {
  private readonly authService = inject(AuthService);
  private readonly attachmentsService = inject(AttachmentsService);
  private readonly messageService = inject(MessageService);

  readonly taskId = input.required<string>();

  readonly attachments = signal<TaskAttachment[]>([]);
  readonly uploadingFiles = signal<UploadingFile[]>([]);
  readonly isLoading = signal(true);
  readonly isDragging = signal(false);

  readonly activeCount = computed(() => this.attachments().filter(a => !a.deletedAt).length);
  readonly isAtLimit = computed(() => this.activeCount() >= 10);
  readonly canUpload = computed(() =>
    permissions.canUploadAttachment(this.authService.globalRole() ?? 'USUARIO_FINAL'),
  );

  readonly ACCEPTED_FORMATS = '.pdf,.xls,.xlsx,.doc,.docx,.png,.jpg,.jpeg,.webp,.gif';

  ngOnInit(): void {
    this.loadAttachments();
  }

  private loadAttachments(): void {
    this.isLoading.set(true);
    this.attachmentsService.getAttachments(this.taskId()).subscribe({
      next: (list) => { this.attachments.set(list); this.isLoading.set(false); },
      error: () => { this.isLoading.set(false); },
    });
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.isAtLimit() && this.canUpload()) {
      this.isDragging.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.processFiles(files);
    }
  }

  onFilesSelected(fileList: FileList): void {
    this.processFiles(fileList);
  }

  private processFiles(fileList: FileList): void {
    const files = Array.from(fileList);
    const valid: File[] = [];

    for (const file of files) {
      if (!this.attachmentsService.isAllowedMimeType(file)) {
        this.messageService.add({ severity: 'error', summary: `Formato no permitido: ${file.name}` });
        continue;
      }
      if (!this.attachmentsService.isWithinSizeLimit(file)) {
        this.messageService.add({ severity: 'error', summary: `${file.name} supera el límite de 25 MB` });
        continue;
      }
      valid.push(file);
    }

    const remainingSlots = 10 - this.activeCount();
    if (valid.length > remainingSlots) {
      this.messageService.add({ severity: 'error', summary: `Se superaría el límite de 10 adjuntos. Solo caben ${remainingSlots} más.` });
      valid.splice(remainingSlots);
    }

    for (const file of valid) {
      this.uploadSingleFile(file);
    }
  }

  private uploadSingleFile(file: File): void {
    const uf: UploadingFile = { file, progress: 0, status: 'uploading' };
    this.uploadingFiles.update(list => [...list, uf]);

    let progressSub: Subscription | null = null;
    const progress$ = interval(100).pipe(
      takeWhile(() => this.uploadingFiles().find(u => u.file === file)?.status === 'uploading'),
    );
    progressSub = progress$.subscribe(() => {
      this.uploadingFiles.update(list =>
        list.map(u => u.file === file && u.progress < 90 ? { ...u, progress: u.progress + 5 } : u),
      );
    });

    this.attachmentsService.uploadAttachment(this.taskId(), file).pipe(
      finalize(() => {
        if (progressSub) progressSub.unsubscribe();
      }),
    ).subscribe({
      next: (att) => {
        this.uploadingFiles.update(list => list.filter(u => u.file !== file));
        this.attachments.update(list => [...list, att]);
        this.messageService.add({ severity: 'success', summary: `${file.name} subido correctamente` });
      },
      error: (err) => {
        this.uploadingFiles.update(list =>
          list.map(u => u.file === file ? { ...u, status: 'error' as const, progress: 0, errorMessage: err.message ?? 'Error de subida' } : u),
        );
        this.messageService.add({ severity: 'error', summary: `Error al subir ${file.name}` });
      },
    });
  }

  retryUpload(uf: UploadingFile): void {
    this.uploadingFiles.update(list => list.filter(u => u.file !== uf.file));
    this.uploadSingleFile(uf.file);
  }

  downloadAttachment(att: TaskAttachment): void {
    this.attachmentsService.getAttachmentUrl(att.id).subscribe(url => {
      window.open(url.url, '_blank');
    });
  }

  deleteAttachment(att: TaskAttachment): void {
    this.attachmentsService.deleteAttachment(att.id).subscribe({
      next: () => {
        this.attachments.update(list =>
          list.map(a => a.id === att.id ? { ...a, deletedAt: new Date().toISOString() } : a),
        );
        this.messageService.add({ severity: 'success', summary: 'Adjunto eliminado' });
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error al eliminar adjunto' });
      },
    });
  }

  private getMimeIcon(mimeType: string): string {
    return this.attachmentsService.getMimeTypeIcon(mimeType);
  }

  private formatSize(bytes: number): string {
    return this.attachmentsService.formatFileSize(bytes);
  }
}
