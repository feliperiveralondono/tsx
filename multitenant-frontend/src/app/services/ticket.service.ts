import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { TicketDetail } from '../models/ticket.model';

@Injectable({ providedIn: 'root' })
export class TicketService {
  private readonly apiUrl = '/api/v1/tickets';
  private readonly detailSignal = signal<TicketDetail | null>(null);
  private readonly loadingSignal = signal(false);

  readonly detail = this.detailSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  constructor(private http: HttpClient) {}

  getTicketDetail(ticketId: number): Observable<TicketDetail> {
    this.loadingSignal.set(true);
    return this.http.get<TicketDetail>(`${this.apiUrl}/${ticketId}`).pipe(
      tap(data => {
        this.detailSignal.set(data);
        this.loadingSignal.set(false);
      })
    );
  }
}
