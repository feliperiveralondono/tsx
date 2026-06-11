import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

export interface PlatformConfig {
  logoUrl: string;
  iconUrl: string;
}

@Injectable({ providedIn: 'root' })
export class PlatformService {
  private http = inject(HttpClient);

  private readonly configSignal = signal<PlatformConfig | null>(null);
  readonly config = this.configSignal.asReadonly();

  readonly platformLogoUrl = computed(() => this.config()?.logoUrl ?? null);
  readonly platformIconUrl = computed(() => this.config()?.iconUrl ?? null);

  loadConfig() {
    return this.http.get<PlatformConfig>('/api/v1/platform/config').pipe(
      tap(cfg => this.configSignal.set(cfg))
    );
  }

  uploadLogo(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ logoUrl: string }>('/api/v1/platform/logo', formData).pipe(
      tap(() => this.loadConfig().subscribe())
    );
  }

  uploadIcon(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ iconUrl: string }>('/api/v1/platform/icon', formData).pipe(
      tap(() => this.loadConfig().subscribe())
    );
  }
}
