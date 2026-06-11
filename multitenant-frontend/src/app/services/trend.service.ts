import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface TrendAlert {
  id: string;
  clusterTopic: string;
  growthPercent: number;
  avgCount: number;
  currentCount: number;
  message: string;
  severity: string;
  createdAt: string;
  acknowledged: boolean;
}

export interface TrendCluster {
  id: string;
  topic: string;
  count: number;
  keywords: string[];
  alertTriggered: boolean;
}

export interface WeeklyReport {
  tenantId: string;
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
  topRecurring: { topic: string; count: number; keywords: string[]; alertTriggered: boolean }[];
  totalClusters: number;
  activeAlerts: number;
}

@Injectable({ providedIn: 'root' })
export class TrendService {
  private readonly apiUrl = '/api/v1/trends';
  readonly alerts = signal<TrendAlert[]>([]);
  readonly clusters = signal<TrendCluster[]>([]);
  readonly liveAlert = signal<TrendAlert | null>(null);
  private ws: WebSocket | null = null;

  constructor(private http: HttpClient) {}

  fetchHeatmap(): Observable<any> {
    return this.http.get(`${this.apiUrl}/heatmap`);
  }

  fetchClusters(): Observable<TrendCluster[]> {
    return this.http.get<TrendCluster[]>(`${this.apiUrl}/clusters`).pipe(
      tap(c => this.clusters.set(c))
    );
  }

  fetchAlerts(): Observable<TrendAlert[]> {
    return this.http.get<TrendAlert[]>(`${this.apiUrl}/alerts`).pipe(
      tap(a => this.alerts.set(a))
    );
  }

  fetchReport(): Observable<WeeklyReport> {
    return this.http.get<WeeklyReport>(`${this.apiUrl}/report`);
  }

  triggerAnalysis(): Observable<string> {
    return this.http.post(`${this.apiUrl}/analyze`, {}, { responseType: 'text' });
  }

  connectWebSocket(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws/trends`;

    this.ws = new WebSocket(url);
    this.ws.onmessage = (msg) => {
      try {
        const event = JSON.parse(msg.data);
        if (event.type === 'TREND_ALERT') {
          const alert: TrendAlert = event.data;
          this.liveAlert.set(alert);
          this.alerts.update(list => [alert, ...list].slice(0, 50));
        }
      } catch {
        console.warn('Invalid trend WS message');
      }
    };
    this.ws.onclose = () => setTimeout(() => this.connectWebSocket(), 5000);
  }

  disconnectWebSocket(): void {
    this.ws?.close();
    this.ws = null;
  }
}
