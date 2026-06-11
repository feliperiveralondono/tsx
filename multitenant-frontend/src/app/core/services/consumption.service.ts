import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import type {
  ConsumptionChannel,
  ConsumptionDashboardResponse,
  ConsumptionFilters,
  TenantConsumptionDetail,
  UpdateTenantQuotaRequest,
} from '../types/consumption.types';
import { generateMockDashboard } from '../mocks/mock-consumption';

@Injectable({ providedIn: 'root' })
export class ConsumptionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getDashboard(filters: ConsumptionFilters): Observable<ConsumptionDashboardResponse> {
    const params = new URLSearchParams();
    params.set('preset', filters.preset);
    if (filters.customFrom) params.set('from', filters.customFrom.toISOString());
    if (filters.customTo) params.set('to', filters.customTo.toISOString());
    if (filters.tenantId) params.set('tenantId', filters.tenantId);
    if (filters.channels.length > 0) params.set('channels', filters.channels.join(','));

    return this.http.get<ConsumptionDashboardResponse>(
      `${this.baseUrl}/api/v1/admin/consumption?${params.toString()}`,
    ).pipe(
      catchError(() => of(generateMockDashboard(filters))),
    );
  }

  updateTenantQuotas(request: UpdateTenantQuotaRequest): Observable<TenantConsumptionDetail> {
    return this.http.patch<TenantConsumptionDetail>(
      `${this.baseUrl}/api/v1/admin/consumption/quotas`,
      request,
    ).pipe(
      catchError(() => of({} as TenantConsumptionDetail)),
    );
  }

  exportReport(filters: ConsumptionFilters, format: 'CSV' | 'PDF'): Observable<Blob> {
    if (format === 'CSV') {
      const data = generateMockDashboard(filters);
      let csv = 'Tenant,Emails,WhatsApp,Push,StorageGB,Status\n';
      for (const t of data.tenants) {
        csv += `${t.tenantName},${t.emailsSent},${t.whatsappChats},${t.pushNotifications},${(t.storageUsedBytes / (1024 * 1024 * 1024)).toFixed(2)},${t.quotaStatus}\n`;
      }
      return of(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    }
    const params = new URLSearchParams();
    params.set('format', format);
    params.set('preset', filters.preset);
    if (filters.tenantId) params.set('tenantId', filters.tenantId);
    return this.http.get(`${this.baseUrl}/api/v1/admin/consumption/export?${params.toString()}`, {
      responseType: 'blob',
    }).pipe(
      catchError(() => {
        const data = generateMockDashboard(filters);
        let csv = 'Tenant,Emails,WhatsApp,Push,StorageGB,Status\n';
        for (const t of data.tenants) {
          csv += `${t.tenantName},${t.emailsSent},${t.whatsappChats},${t.pushNotifications},${(t.storageUsedBytes / (1024 * 1024 * 1024)).toFixed(2)},${t.quotaStatus}\n`;
        }
        return of(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      }),
    );
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    if (mb < 1024) return `${mb.toFixed(1)} MB`;
    const gb = mb / 1024;
    return `${gb.toFixed(1)} GB`;
  }

  formatTrend(trend: number): string {
    const prefix = trend >= 0 ? '+' : '';
    return `${prefix}${trend.toFixed(1)}%`;
  }

  getQuotaPercent(used: number, quota: number): number {
    if (quota === 0) return 0;
    return Math.round((used / quota) * 100);
  }

  getChannelIcon(channel: ConsumptionChannel): string {
    switch (channel) {
      case 'EMAIL': return 'pi pi-envelope';
      case 'WHATSAPP': return 'pi pi-whatsapp';
      case 'PUSH_NOTIFICATION': return 'pi pi-bell';
      case 'STORAGE_S3': return 'pi pi-database';
    }
  }

  getChannelLabel(channel: ConsumptionChannel): string {
    switch (channel) {
      case 'EMAIL': return 'Emails';
      case 'WHATSAPP': return 'Chats WhatsApp';
      case 'PUSH_NOTIFICATION': return 'Notificaciones Push';
      case 'STORAGE_S3': return 'Almacenamiento S3';
    }
  }

  getChannelColor(channel: ConsumptionChannel): string {
    switch (channel) {
      case 'EMAIL': return '#6366F1';
      case 'WHATSAPP': return '#25D366';
      case 'PUSH_NOTIFICATION': return '#F59E0B';
      case 'STORAGE_S3': return '#3B82F6';
    }
  }
}
