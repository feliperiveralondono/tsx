import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap, catchError } from 'rxjs';
import { Tenant, CreateTenantRequest, CountryInfo, DocumentTypeInfo } from '../models/tenant.model';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly apiUrl = '/admin/tenants';
  private readonly tenantsSignal = signal<Tenant[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly moduleSignal = signal<Record<string, boolean>>({});
  private readonly myModulesSignal = signal<Record<string, boolean>>({});

  readonly tenants = this.tenantsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly activeTenants = computed(() => this.tenants().filter(t => t.status === 'ACTIVE'));
  readonly inactiveTenants = computed(() => this.tenants().filter(t => t.status === 'INACTIVE'));
  readonly moduleStatuses = this.moduleSignal.asReadonly();

  readonly projectsEnabled = computed(() => this.myModulesSignal()['projects'] ?? false);

  constructor(private http: HttpClient) {}

  fetchTenants(): Observable<Tenant[]> {
    this.loadingSignal.set(true);
    return this.http.get<Tenant[]>(this.apiUrl).pipe(
      tap(tenants => {
        this.tenantsSignal.set(tenants);
        this.loadingSignal.set(false);
      })
    );
  }

  fetchMyModules(): Observable<{module: string; enabled: boolean}[]> {
    return this.http.get<{module: string; enabled: boolean}[]>('/api/tenants/my-modules').pipe(
      tap(modules => {
        const map: Record<string, boolean> = {};
        for (const m of modules) {
          map[m.module] = m.enabled;
        }
        this.myModulesSignal.set(map);
      }),
      catchError(() => {
        this.myModulesSignal.set({});
        return of([]);
      })
    );
  }

  fetchProjectModules(): Observable<{tenantId: string; enabled: boolean}[]> {
    return this.http.get<{tenantId: string; enabled: boolean}[]>(`/api/v1/admin/tenants/modules/projects`).pipe(
      tap(modules => {
        const map: Record<string, boolean> = {};
        for (const m of modules) {
          map[m.tenantId] = m.enabled;
        }
        this.moduleSignal.set(map);
      })
    );
  }

  toggleProjectModule(tenantId: number, enabled: boolean): Observable<any> {
    return this.http.patch(`/api/v1/admin/tenants/${tenantId}/modules/projects`, { enabled });
  }

  updateModuleLocally(tenantSlug: string, enabled: boolean): void {
    this.moduleSignal.update(map => ({ ...map, [tenantSlug]: enabled }));
  }

  createTenant(dto: CreateTenantRequest): Observable<Tenant> {
    return this.http.post<Tenant>(this.apiUrl, dto).pipe(
      tap(tenant => {
        this.tenantsSignal.update(tenants => [...tenants, tenant]);
        this.moduleSignal.update(map => ({ ...map, [tenant.tenantId]: false }));
      })
    );
  }

  getTenant(id: number): Observable<Tenant> {
    return this.http.get<Tenant>(`${this.apiUrl}/${id}`);
  }

  updateTenant(id: number, dto: Partial<CreateTenantRequest>): Observable<Tenant> {
    return this.http.patch<Tenant>(`${this.apiUrl}/${id}`, dto).pipe(
      tap(updated => {
        this.tenantsSignal.update(tenants => tenants.map(t => t.id === id ? updated : t));
      })
    );
  }

  deleteTenant(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        this.tenantsSignal.update(tenants => tenants.filter(t => t.id !== id));
      })
    );
  }

  getCountries(): Observable<CountryInfo[]> {
    return this.http.get<CountryInfo[]>(`${this.apiUrl}/countries`);
  }

  getDocumentTypes(country?: string): Observable<any> {
    const params = country ? `?country=${country}` : '';
    return this.http.get(`${this.apiUrl}/document-types${params}`);
  }

  checkHealth(url: string): Observable<any> {
    return this.http.get(`/admin/tenants/health-check?url=${encodeURIComponent(url)}`);
  }

  uploadLogo(slug: string, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`/api/tenants/${slug}/logo`, formData);
  }
}
