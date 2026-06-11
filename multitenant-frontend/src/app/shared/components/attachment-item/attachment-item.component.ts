import { Component, input, output, inject, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmPopupModule } from 'primeng/confirmpopup';
import { ConfirmationService } from 'primeng/api';
import type { TaskAttachment } from '../../../core/types/domain.types';
import { AuthService } from '../../../core/services/auth.service';
import { permissions } from '../../../core/utils/permissions';
import { FileSizePipe } from '../../../core/pipes/file-size.pipe';

@Component({
  selector: 'app-attachment-item',
  standalone: true,
  imports: [DatePipe, ButtonModule, AvatarModule, TooltipModule, ConfirmPopupModule, FileSizePipe],
  template: `
    <div class="attachment-row">
      @if (mimeIcon(); as icon) {
        <i [class]="icon"></i>
      }

      <span class="att-name" [pTooltip]="attachment().originalName" tooltipPosition="top">{{ attachment().originalName }}</span>
      <span class="att-size">{{ attachment().sizeBytes | fileSize }}</span>

      @if (uploaderInfo(); as info) {
        <p-avatar
          [label]="info.initials"
          size="small"
          [pTooltip]="info.fullName + ' - ' + (attachment().uploadedAt | date:'d MMM y, HH:mm')"
          tooltipPosition="top"
        />
      }

      <button pButton icon="pi pi-download" size="small" text severity="secondary" (click)="onDownload.emit()" pTooltip="Descargar" />
      @if (canDelete()) {
        <button
          pButton
          icon="pi pi-trash"
          size="small"
          text
          severity="danger"
          (click)="confirmDelete($event)"
          pTooltip="Eliminar"
        />
      }
    </div>
  `,
  styles: [`
    .attachment-row { display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 0.75rem; background: #f9f9fb; border-radius: 8px; }
    .att-name { flex: 1; font-size: 0.8125rem; color: #1a1a2e; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .att-size { font-size: 0.75rem; color: #8e8e93; white-space: nowrap; }
  `]
})
export class AttachmentItemComponent {
  private readonly authService = inject(AuthService);
  private readonly confirmationService = inject(ConfirmationService);

  readonly attachment = input.required<TaskAttachment>();
  readonly onDownload = output<void>();
  readonly onDelete = output<void>();

  readonly mimeIcon = computed(() => {
    const mt = this.attachment().mimeType;
    if (mt === 'application/pdf') return 'pi pi-file-pdf';
    if (mt.includes('spreadsheet') || mt.includes('excel')) return 'pi pi-file-excel';
    if (mt.includes('document') || mt.includes('msword')) return 'pi pi-file-word';
    if (mt.startsWith('image/')) return 'pi pi-image';
    return 'pi pi-file';
  });

  readonly uploaderInfo = computed(() => {
    const name = this.attachment().uploadedBy;
    return { initials: name[0]?.toUpperCase() ?? '?', fullName: name };
  });

  readonly canDelete = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return false;
    const att = this.attachment();
    return permissions.canDeleteAttachment(user.globalRole, null, user.userId, att.uploadedBy);
  });

  confirmDelete(event: Event): void {
    this.confirmationService.confirm({
      target: event.target as EventTarget,
      message: '¿Eliminar este adjunto?',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.onDelete.emit(),
    });
  }
}
