import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface UserTicket {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  source: string;
  type?: string;
  created_by: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  sla_deadline?: string;
  sla_priority?: string;
  sla_response_time_minutes?: number;
  sla_resolution_time_minutes?: number;
}

export interface TicketResponse {
  id: number;
  ticketId: number;
  content: string;
  author: string;
  authorRole: string;
  createdAt: string;
}

export interface TicketAttachment {
  id: number;
  ticketId: number;
  fileName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  createdBy: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class UserTicketService {
  private readonly apiUrl = '/api/v1/user/tickets';
  private readonly ticketsSignal = signal<UserTicket[]>([]);
  readonly tickets = this.ticketsSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetchMyTickets(): Observable<UserTicket[]> {
    return this.http.get<UserTicket[]>(this.apiUrl).pipe(
      tap(t => this.ticketsSignal.set(t))
    );
  }

  getTicket(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  getResponses(ticketId: number): Observable<TicketResponse[]> {
    return this.http.get<TicketResponse[]>(`${this.apiUrl}/${ticketId}/responses`);
  }

  addResponse(ticketId: number, content: string): Observable<TicketResponse> {
    return this.http.post<TicketResponse>(`${this.apiUrl}/${ticketId}/responses`, { content });
  }

  uploadAttachment(ticketId: number, file: File): Observable<TicketAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<TicketAttachment>(`${this.apiUrl}/${ticketId}/attachments`, formData);
  }

  getAttachments(ticketId: number): Observable<TicketAttachment[]> {
    return this.http.get<TicketAttachment[]>(`${this.apiUrl}/${ticketId}/attachments`);
  }
}
