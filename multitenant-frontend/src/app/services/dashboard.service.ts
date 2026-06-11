import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, of, tap } from 'rxjs';
import { AnalyticsDTO } from '../models/analytics.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly apiUrl = '/api/v1/analytics';
  private readonly analyticsSignal = signal<AnalyticsDTO | null>(null);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly analytics = this.analyticsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetchAnalytics(startDate?: string, endDate?: string, priority?: string, assignedTo?: string): Observable<AnalyticsDTO | null> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (priority) params.set('priority', priority);
    if (assignedTo) params.set('assignedTo', assignedTo);
    const url = this.apiUrl + (params.toString() ? '?' + params.toString() : '');
    return this.http.get<AnalyticsDTO>(url).pipe(
      tap({
        next: data => {
          this.analyticsSignal.set(data);
          this.loadingSignal.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.errorSignal.set(err.status === 0 ? 'Error de conexión' : `${err.status}: ${err.statusText}`);
          this.loadingSignal.set(false);
        }
      }),
      catchError(() => of(null))
    );
  }

  getSseStream(): EventSource {
    return new EventSource(this.apiUrl + '/stream');
  }
}
