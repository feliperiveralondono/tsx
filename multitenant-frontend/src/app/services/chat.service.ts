import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { WhatsAppMessage, ChatSession, WhatsAppEvent, PresenceEvent } from '../models/chat.model';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly apiUrl = '/api/v1/whatsapp';
  private readonly sessionsSignal = signal<ChatSession[]>([]);
  private readonly messagesSignal = signal<WhatsAppMessage[]>([]);
  private readonly activeEventSignal = signal<WhatsAppEvent | null>(null);
  private readonly presenceSignal = signal<PresenceEvent[]>([]);
  private ws: WebSocket | null = null;
  private presenceSource: EventSource | null = null;
  private tenantId = '';

  readonly sessions = this.sessionsSignal.asReadonly();
  readonly messages = this.messagesSignal.asReadonly();
  readonly activeEvent = this.activeEventSignal.asReadonly();
  readonly presenceEvents = this.presenceSignal.asReadonly();

  constructor(private http: HttpClient) {
    const stored = localStorage.getItem('tenantId');
    if (stored) this.tenantId = stored;
  }

  setTenant(id: string): void {
    this.tenantId = id;
  }

  fetchSessions(): Observable<ChatSession[]> {
    return this.http.get<ChatSession[]>(`${this.apiUrl}/sessions`).pipe(
      tap(s => this.sessionsSignal.set(s))
    );
  }

  fetchMessages(chatId: string): Observable<WhatsAppMessage[]> {
    return this.http.get<WhatsAppMessage[]>(`${this.apiUrl}/chats/${chatId}/messages`).pipe(
      tap(m => this.messagesSignal.set(m))
    );
  }

  sendMessage(chatId: string, content: string): Observable<WhatsAppMessage> {
    return this.http.post<WhatsAppMessage>(`${this.apiUrl}/chats/${chatId}/send`, { content });
  }

  markAsRead(chatId: string, agentId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/chats/${chatId}/read`, { agentId }).pipe(
      tap(() => {
        this.sessionsSignal.update(sessions =>
          sessions.map(s => s.chatId === chatId ? { ...s, unreadCount: 0 } : s)
        );
      })
    );
  }

  joinPresence(chatId: string, agentId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/presence/join`, { chatId, agentId });
  }

  leavePresence(chatId: string, agentId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/presence/leave`, { chatId, agentId });
  }

  heartbeatPresence(chatId: string, agentId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/presence/heartbeat`, { chatId, agentId });
  }

  connectWebSocket(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws/whatsapp`;

    this.ws = new WebSocket(url);

    this.ws.onmessage = (msg) => {
      try {
        const event: WhatsAppEvent = JSON.parse(msg.data);
        this.activeEventSignal.set(event);

        if (event.type === 'NEW_MESSAGE') {
          this.messagesSignal.update(list => {
            if (list.some(m => m.id === event.messageId)) return list;
            const newMsg: WhatsAppMessage = {
              id: event.messageId,
              tenantId: event.tenantId,
              chatId: event.chatId,
              fromNumber: event.fromNumber,
              toNumber: '',
              content: event.content,
              mediaUrl: event.mediaUrl,
              mediaType: event.mediaType,
              mediaMimeType: null,
              direction: event.direction as 'INBOUND' | 'OUTBOUND',
              status: 'RECEIVED',
              agentId: null,
              waMessageId: event.messageId,
              createdAt: new Date(event.timestamp).toISOString(),
              readAt: null
            };
            return [...list, newMsg];
          });

          this.sessionsSignal.update(sessions => {
            const idx = sessions.findIndex(s => s.chatId === event.chatId);
            if (idx >= 0) {
              const updated = { ...sessions[idx] };
              updated.lastMessagePreview = event.content || '[' + event.mediaType + ']';
              updated.lastMessageAt = new Date(event.timestamp).toISOString();
              updated.unreadCount += 1;
              const copy = [...sessions];
              copy.splice(idx, 1);
              return [updated, ...copy];
            }
            return sessions;
          });
        }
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
    this.disconnectPresence();
  }

  connectPresence(): void {
    if (this.presenceSource) return;
    if (!this.tenantId) return;

    this.presenceSource = new EventSource(`${this.apiUrl}/presence/events`);
    this.presenceSource.onmessage = (event) => {
      try {
        const data: PresenceEvent = JSON.parse(event.data);
        this.presenceSignal.update(list => [...list, data]);

        this.sessionsSignal.update(sessions =>
          sessions.map(s => {
            if (s.chatId !== data.chatId) return s;
            const agents = data.type === 'JOINED'
              ? (s.agentsReading.includes(data.agentId) ? s.agentsReading : [...s.agentsReading, data.agentId])
              : s.agentsReading.filter(a => a !== data.agentId);
            return { ...s, agentsReading: agents };
          })
        );
      } catch {
        // ignore parse errors
      }
    };
  }

  disconnectPresence(): void {
    this.presenceSource?.close();
    this.presenceSource = null;
  }
}
