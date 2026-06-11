import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface WhatsAppSettings {
  id?: number;
  tenantId?: string;
  phoneNumberId: string;
  apiToken: string;
  verifyToken: string;
  businessAccountId: string;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class WhatsAppSettingsService {
  private readonly apiUrl = '/api/v1/whatsapp/settings';
  private readonly settingsSignal = signal<WhatsAppSettings | null>(null);
  readonly settings = this.settingsSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetch(): Observable<WhatsAppSettings> {
    return this.http.get<WhatsAppSettings>(this.apiUrl).pipe(
      tap(s => this.settingsSignal.set(s))
    );
  }

  create(settings: WhatsAppSettings): Observable<WhatsAppSettings> {
    return this.http.post<WhatsAppSettings>(this.apiUrl, settings).pipe(
      tap(s => this.settingsSignal.set(s))
    );
  }

  update(settings: WhatsAppSettings): Observable<WhatsAppSettings> {
    return this.http.put<WhatsAppSettings>(this.apiUrl, settings).pipe(
      tap(s => this.settingsSignal.set(s))
    );
  }

  delete(): Observable<void> {
    return this.http.delete<void>(this.apiUrl).pipe(
      tap(() => this.settingsSignal.set(null))
    );
  }
}
