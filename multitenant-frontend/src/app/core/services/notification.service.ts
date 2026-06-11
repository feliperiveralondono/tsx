import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly messageService = inject(MessageService);

  success(message: string, detail?: string): void {
    this.messageService.add({ severity: 'success', summary: message, detail, life: 3000 });
  }

  error(message: string, detail?: string): void {
    this.messageService.add({ severity: 'error', summary: message, detail, life: 5000 });
  }

  info(message: string, detail?: string): void {
    this.messageService.add({ severity: 'info', summary: message, detail, life: 4000 });
  }

  warn(message: string, detail?: string): void {
    this.messageService.add({ severity: 'warn', summary: message, detail, life: 4000 });
  }

  loading(message: string): void {
    this.messageService.add({ severity: 'info', summary: message, icon: 'pi pi-spin pi-spinner', sticky: true, closable: false });
  }

  clear(): void {
    this.messageService.clear();
  }
}
