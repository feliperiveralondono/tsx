import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { SuperAdminTenant, TenantRegistrationRequest } from '../models/tenant.model';

export interface DatabaseStats {
  postgres: { sizeBytes: number; error?: string };
  mongodb: { sizeBytes: number; storageSizeBytes: number; collections: number; documents: number; error?: string };
}

@Injectable({ providedIn: 'root' })
export class SuperAdminService {
  private readonly apiUrl = '/api/v1/admin/tenants';
  private readonly tenantsSignal = signal<SuperAdminTenant[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly moduleSignal = signal<Record<string, boolean>>({});

  readonly tenants = this.tenantsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly moduleStatuses = this.moduleSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetchTenants(): Observable<SuperAdminTenant[]> {
    this.loadingSignal.set(true);
    return this.http.get<SuperAdminTenant[]>(this.apiUrl).pipe(
      tap(tenants => {
        this.tenantsSignal.set(tenants);
        this.loadingSignal.set(false);
      })
    );
  }

  fetchProjectModules(): Observable<{tenantId: string; enabled: boolean}[]> {
    return this.http.get<{tenantId: string; enabled: boolean}[]>(`${this.apiUrl}/modules/projects`).pipe(
      tap(modules => {
        const map: Record<string, boolean> = {};
        for (const m of modules) {
          map[m.tenantId] = m.enabled;
        }
        this.moduleSignal.set(map);
      })
    );
  }

  provisionTenant(request: TenantRegistrationRequest): Observable<SuperAdminTenant> {
    return this.http.post<SuperAdminTenant>(this.apiUrl, request).pipe(
      tap(tenant => {
        this.tenantsSignal.update(list => [...list, tenant]);
        this.moduleSignal.update(map => ({ ...map, [tenant.tenantId]: false }));
      })
    );
  }

  checkHealth(): Observable<any> {
    return this.http.get(this.apiUrl + '/health');
  }

  updateTenant(id: number, dto: any): Observable<any> {
    return this.http.patch(`/admin/tenants/${id}`, dto).pipe(
      tap((res: any) => {
        this.tenantsSignal.update(list =>
          list.map(t => t.id === id ? { ...t, ...dto, ...res } : t)
        );
      })
    );
  }

  toggleProjectModule(tenantId: number, enabled: boolean): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${tenantId}/modules/projects`, { enabled });
  }

  updateModuleLocally(tenantSlug: string, enabled: boolean): void {
    this.moduleSignal.update(map => ({ ...map, [tenantSlug]: enabled }));
  }

  updateTenantLocally(id: number, partial: Partial<SuperAdminTenant>): void {
    this.tenantsSignal.update(list =>
      list.map(t => t.id === id ? { ...t, ...partial } : t)
    );
  }

  uploadLogo(slug: string, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`/api/tenants/${slug}/logo`, formData);
  }

  getDatabaseStats(): Observable<DatabaseStats> {
    return this.http.get<DatabaseStats>('/admin/tenants/db-stats');
  }
}
