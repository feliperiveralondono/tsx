import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TicketResponse } from './user-ticket.service';

export interface AgentTicket {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  source: string;
  created_by: string;
  assigned_to: string;
  created_at: string;
  updated_at: string;
  sla_deadline?: string;
  sla_priority?: string;
  sla_response_time_minutes?: number;
  sla_resolution_time_minutes?: number;
}

@Injectable({ providedIn: 'root' })
export class AgentTicketService {
  private readonly apiUrl = '/api/v1/agent/tickets';

  constructor(private http: HttpClient) {}

  listAll(): Observable<AgentTicket[]> {
    return this.http.get<AgentTicket[]>(this.apiUrl);
  }

  getTicket(id: number): Observable<AgentTicket> {
    return this.http.get<AgentTicket>(`${this.apiUrl}/${id}`);
  }

  getResponses(ticketId: number): Observable<TicketResponse[]> {
    return this.http.get<TicketResponse[]>(`${this.apiUrl}/${ticketId}/responses`);
  }

  addResponse(ticketId: number, content: string): Observable<TicketResponse> {
    return this.http.post<TicketResponse>(`${this.apiUrl}/${ticketId}/responses`, { content });
  }

  updateStatus(ticketId: number, status: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${ticketId}/status`, { status });
  }

  assignTicket(ticketId: number, assignedTo: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${ticketId}/assign`, { assignedTo });
  }

  listAgents(): Observable<{ username: string; email: string; nombre: string }[]> {
    return this.http.get<{ username: string; email: string; nombre: string }[]>(`${this.apiUrl}/agents`);
  }

  requestInfo(ticketId: number, content: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${ticketId}/request-info`, { content });
  }
}
