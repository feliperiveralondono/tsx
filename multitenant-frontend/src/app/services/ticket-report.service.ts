import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { TicketReportDTO, TicketReportFilters } from '../models/ticket-report.model';

@Injectable({ providedIn: 'root' })
export class TicketReportService {
  private readonly apiUrl = '/api/v1/agent/reports';
  private readonly reportSignal = signal<TicketReportDTO | null>(null);
  private readonly loadingSignal = signal(false);

  readonly report = this.reportSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetchReport(filters: Partial<TicketReportFilters>): Observable<TicketReportDTO> {
    this.loadingSignal.set(true);

    let params = new HttpParams();
    if (filters.startDate) params = params.set('startDate', filters.startDate);
    if (filters.endDate) params = params.set('endDate', filters.endDate);
    if (filters.status?.length) params = params.set('status', filters.status.join(','));
    if (filters.priority?.length) params = params.set('priority', filters.priority.join(','));
    if (filters.source?.length) params = params.set('source', filters.source.join(','));
    if (filters.assignedTo) params = params.set('assignedTo', filters.assignedTo);
    if (filters.ratingMin != null) params = params.set('ratingMin', filters.ratingMin);
    if (filters.ratingMax != null) params = params.set('ratingMax', filters.ratingMax);
    if (filters.durationMin != null) params = params.set('durationMin', filters.durationMin);
    if (filters.durationMax != null) params = params.set('durationMax', filters.durationMax);

    return this.http.get<TicketReportDTO>(this.apiUrl, { params }).pipe(
      tap(data => {
        this.reportSignal.set(data);
        this.loadingSignal.set(false);
      })
    );
  }
}
