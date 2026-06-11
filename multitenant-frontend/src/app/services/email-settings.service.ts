import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap, catchError } from 'rxjs';

export interface EmailSettings {
  id?: number;
  tenantId?: string;
  provider: string;
  smtpHost: string;
  smtpPort: number;
  smtpUsername: string;
  smtpPassword: string;
  fromEmail: string;
  fromName: string;
  active: boolean;
  properties: string;
}

export interface ProviderField {
  key: string;
  label: string;
  type: string;
  required: boolean;
  placeholder: string;
  defaultValue: string;
  options?: string[];
}

export interface ProviderInfo {
  code: string;
  name: string;
  host: string;
  port: number;
  fields: ProviderField[];
}

@Injectable({ providedIn: 'root' })
export class EmailSettingsService {
  private readonly apiUrl = '/admin/email-settings';
  private readonly settingsSignal = signal<EmailSettings | null>(null);
  readonly settings = this.settingsSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetchActive(): Observable<EmailSettings | null> {
    return this.http.get<EmailSettings>(`${this.apiUrl}/active`).pipe(
      tap(s => this.settingsSignal.set(s)),
      catchError(() => of(null))
    );
  }

  create(settings: EmailSettings): Observable<EmailSettings> {
    return this.http.post<EmailSettings>(this.apiUrl, settings).pipe(
      tap(s => this.settingsSignal.set(s))
    );
  }

  update(id: number, settings: EmailSettings): Observable<EmailSettings> {
    return this.http.put<EmailSettings>(`${this.apiUrl}/${id}`, settings).pipe(
      tap(s => this.settingsSignal.set(s))
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.settingsSignal.set(null))
    );
  }

  test(request: any): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/test`, request);
  }

  getProviders(): Observable<Record<string, ProviderInfo>> {
    return this.http.get<Record<string, ProviderInfo>>(`${this.apiUrl}/providers`);
  }
}
