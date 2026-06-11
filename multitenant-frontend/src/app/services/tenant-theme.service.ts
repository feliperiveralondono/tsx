import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { tap } from 'rxjs';

export interface TenantConfig {
  id: number;
  nombre: string;
  slug: { value: string };
  pais: string;
  idioma: string;
  moneda: string;
  zonaHoraria: string;
  logoUrl: string | null;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class TenantThemeService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private readonly configSignal = signal<TenantConfig | null>(null);
  readonly config = this.configSignal.asReadonly();

  readonly logoUrl = computed(() => {
    const cfg = this.configSignal();
    if (cfg?.logoUrl) return cfg.logoUrl;
    return null;
  });

  readonly tenantName = computed(() => this.configSignal()?.nombre ?? 'TSX');

  loadConfig(slug: string) {
    return this.http.get<TenantConfig>(`/api/tenants/${slug}/config`).pipe(
      tap(cfg => this.configSignal.set(cfg))
    );
  }

  /** Call after login with the tenantId from the auth response */
  loadFromAuth() {
    const slug = this.auth.user()?.tenantId;
    if (slug) {
      this.loadConfig(slug).subscribe();
    }
  }
}
