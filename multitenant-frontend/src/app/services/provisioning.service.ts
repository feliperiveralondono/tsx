import { Injectable, signal } from '@angular/core';
import { ProvisioningStatus } from '../models/provisioning-status.model';

@Injectable({ providedIn: 'root' })
export class ProvisioningService {
  private eventSource: EventSource | null = null;

  readonly currentStatus = signal<ProvisioningStatus | null>(null);
  readonly isStreaming = signal(false);

  connect(tenantId: string): void {
    this.disconnect();
    this.isStreaming.set(true);

    this.eventSource = new EventSource(`/api/v1/admin/tenants/provision/stream/${tenantId}`);

    this.eventSource.onmessage = (event) => {
      const data: ProvisioningStatus = JSON.parse(event.data);
      this.currentStatus.set(data);

      if (data.percentage >= 100) {
        setTimeout(() => this.reset(), 3000);
      }
    };

    this.eventSource.onerror = () => {
      const current = this.currentStatus();
      if (!current || current.percentage < 100) {
        this.currentStatus.set({
          tenantId,
          step: 'ERROR',
          percentage: 0,
          message: 'Error en la conexión SSE'
        });
      }
      this.disconnect();
    };
  }

  disconnect(): void {
    this.eventSource?.close();
    this.eventSource = null;
    this.isStreaming.set(false);
  }

  reset(): void {
    this.disconnect();
    this.currentStatus.set(null);
  }
}
