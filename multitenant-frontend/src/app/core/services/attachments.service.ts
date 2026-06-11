import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import type { TaskAttachment } from '../types/domain.types';
import { ApiService } from './api.service';

export interface UploadingFile {
  file: File;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  errorMessage?: string;
}

@Injectable({ providedIn: 'root' })
export class AttachmentsService {
  private readonly api = inject(ApiService);

  readonly ALLOWED_MIME_TYPES = new Set([
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  ]);

  readonly MAX_SIZE_BYTES = 26_214_400;

  isAllowedMimeType(file: File): boolean {
    return this.ALLOWED_MIME_TYPES.has(file.type);
  }

  isWithinSizeLimit(file: File): boolean {
    return file.size <= this.MAX_SIZE_BYTES;
  }

  getMimeTypeIcon(mimeType: string): string {
    if (mimeType === 'application/pdf') return 'pi pi-file-pdf';
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'pi pi-file-excel';
    if (mimeType.includes('document') || mimeType.includes('msword')) return 'pi pi-file-word';
    if (mimeType.startsWith('image/')) return 'pi pi-image';
    return 'pi pi-file';
  }

  getMimeTypeSeverity(mimeType: string): string {
    if (mimeType === 'application/pdf') return 'danger';
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'success';
    if (mimeType.includes('document') || mimeType.includes('msword')) return 'info';
    if (mimeType.startsWith('image/')) return 'warn';
    return 'contrast';
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  getAttachments(taskId: string): Observable<TaskAttachment[]> {
    return this.api.getAttachments(taskId);
  }

  uploadAttachment(taskId: string, file: File): Observable<TaskAttachment> {
    return this.api.uploadAttachment(taskId, file);
  }

  deleteAttachment(attachmentId: string): Observable<void> {
    return this.api.deleteAttachment(attachmentId);
  }

  getAttachmentUrl(attachmentId: string): Observable<{ url: string; expiresIn: number }> {
    return this.api.getAttachmentUrl(attachmentId);
  }
}
