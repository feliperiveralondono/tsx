import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { EscalationRule, EscalationEvent, EscalationAuditEntry } from '../models/escalation.model';

@Injectable({ providedIn: 'root' })
export class EscalationService {
  private readonly apiUrl = '/api/v1/escalations';
  private readonly rulesSignal = signal<EscalationRule[]>([]);
  private readonly eventsSignal = signal<EscalationEvent[]>([]);
  private readonly auditSignal = signal<EscalationAuditEntry[]>([]);
  private ws: WebSocket | null = null;

  readonly rules = this.rulesSignal.asReadonly();
  readonly events = this.eventsSignal.asReadonly();
  readonly audit = this.auditSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetchRules(): Observable<EscalationRule[]> {
    return this.http.get<EscalationRule[]>(this.apiUrl + '/rules').pipe(
      tap(r => this.rulesSignal.set(r))
    );
  }

  fetchAuditLogs(): Observable<EscalationAuditEntry[]> {
    return this.http.get<EscalationAuditEntry[]>(this.apiUrl + '/audit').pipe(
      tap(a => this.auditSignal.set(a))
    );
  }

  connectWebSocket(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws/escalations`;

    this.ws = new WebSocket(url);

    this.ws.onmessage = (msg) => {
      try {
        const event: EscalationEvent = JSON.parse(msg.data);
        this.eventsSignal.update(list => [event, ...list].slice(0, 50));
      } catch {
        console.warn('Invalid WebSocket message:', msg.data);
      }
    };

    this.ws.onclose = () => {
      setTimeout(() => this.connectWebSocket(), 5000);
    };
  }

  disconnectWebSocket(): void {
    this.ws?.close();
    this.ws = null;
  }
}
