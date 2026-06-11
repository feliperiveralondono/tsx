import { Component, inject, input, output, signal, computed } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SliderModule } from 'primeng/slider';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastModule } from 'primeng/toast';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import type { ProjectTask } from '../../../core/types/domain.types';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-convert-to-user-story-dialog',
  standalone: true,
  imports: [DialogModule, ButtonModule, InputTextModule, MessageModule, SliderModule, InputNumberModule, ToastModule, FormsModule],
  providers: [MessageService],
  template: `
    <p-dialog
      [visible]="visible()"
      header="Convertir a Historia de Usuario"
      [modal]="true"
      [style]="{ width: '480px' }"
      (onHide)="cancel()"
    >
      <div class="dialog-body">
        <p-message
          severity="warn"
          text="Esta acción vinculará el ticket con HelpDesk TSX y convertirá la tarea en Historia de Usuario. No se puede deshacer."
        />

        <div class="field">
          <label for="ticketId">ID de Ticket Externo *</label>
          <input
            id="ticketId"
            pInputText
            type="text"
            [(ngModel)]="ticketId"
            placeholder="Ej: TICKET-456"
            class="w-full"
          />
        </div>

        <div class="field">
          <label for="newTitle">Nuevo título *</label>
          <input
            id="newTitle"
            pInputText
            type="text"
            [(ngModel)]="newTitle"
            class="w-full"
          />
        </div>

        <div class="field">
          <label>Nueva descripción</label>
          <textarea
            pInputTextarea
            [(ngModel)]="newDescription"
            rows="4"
            placeholder="Describe la funcionalidad deseada…"
            class="w-full"
          ></textarea>
        </div>

        <div class="field">
          <label>Story Points: {{ storyPoints() }}</label>
          <p-slider [(ngModel)]="storyPoints" [min]="0" [max]="21" [step]="1" />
          <p-inputNumber [(ngModel)]="storyPoints" [min]="0" [max]="21" class="mt-2" />
        </div>
      </div>

      <ng-template pTemplate="footer">
        <button pButton label="Cancelar" severity="secondary" (click)="cancel()"></button>
        <button
          pButton
          label="Convertir"
          severity="help"
          [loading]="isConverting()"
          [disabled]="!ticketId || !newTitle"
          (click)="confirm()"
        ></button>
      </ng-template>
    </p-dialog>

    <p-toast />
  `,
  styles: [`
    .dialog-body { display: flex; flex-direction: column; gap: 1rem; padding: 0.5rem 0; }
    .field { display: flex; flex-direction: column; gap: 0.375rem; }
    .field label { font-size: 0.8125rem; font-weight: 600; color: #565557; }
    .w-full { width: 100%; }
    .mt-2 { margin-top: 0.5rem; }
  `]
})
export class ConvertToUserStoryDialogComponent {
  private readonly messageService = inject(MessageService);
  private readonly api = inject(ApiService);

  readonly visible = input(false);
  readonly task = input<ProjectTask | null>(null);
  readonly onCancel = output<void>();
  readonly onConverted = output<ProjectTask>();

  readonly ticketId = signal('');
  readonly newTitle = signal('');
  readonly newDescription = signal('');
  readonly storyPoints = signal(0);
  readonly isConverting = signal(false);

  confirm(): void {
    const t = this.task();
    if (!t || !this.ticketId() || !this.newTitle()) return;

    this.isConverting.set(true);
    this.api.convertToUserStory(t.id, {
      externalTicketId: this.ticketId(),
      newTitle: this.newTitle(),
      newDescription: this.newDescription(),
    }).subscribe({
      next: (updated) => {
        this.isConverting.set(false);
        this.onConverted.emit(updated);
        this.messageService.add({
          severity: 'success',
          summary: 'Convertida',
          detail: 'La tarea ahora es una Historia de Usuario',
        });
        this.cancel();
      },
      error: () => {
        this.isConverting.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo convertir la tarea' });
      },
    });
  }

  cancel(): void {
    this.ticketId.set('');
    this.newTitle.set('');
    this.newDescription.set('');
    this.storyPoints.set(0);
    this.isConverting.set(false);
    this.onCancel.emit();
  }
}
