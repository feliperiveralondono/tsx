import { Component, OnInit, OnDestroy, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { AiService } from '../../services/ai.service';
import { ChatSession } from '../../models/chat.model';

@Component({
  selector: 'app-unified-inbox',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="h-screen flex flex-col" >
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-3 border-b" style="background:var(--surface-card);border-color:var(--surface-card-border);">
        <div class="flex items-center gap-3">
          <h1 class="text-lg font-bold" style="color:var(--neutral-700);">Bandeja de Entrada</h1>
          <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:var(--brand-primary);color:var(--neutral-700);">
            {{ service.sessions().length }} chats
          </span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs px-2 py-1 rounded" style="background:var(--brand-primary-light);color:var(--brand-primary);">
            {{ wsConnected ? 'Conectado' : 'Reconectando...' }}
          </span>
        </div>
      </div>

      <!-- Main layout -->
      <div class="flex flex-1 overflow-hidden">
        <!-- Left panel: chat list -->
        <div class="w-80 border-r flex flex-col" style="background:var(--surface-card);border-color:var(--surface-card-border);">
          <div class="p-3">
            <input [(ngModel)]="searchTerm" (input)="filterSessions()"
                   class="w-full px-3 py-2 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none"
                   style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);"
                   placeholder="Buscar chat...">
          </div>
          <div class="flex-1 overflow-y-auto">
            @for (session of filteredSessions(); track session.chatId) {
            <div (click)="selectChat(session)"
                 class="flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors"
                 [style.background]="selectedChatId() === session.chatId ? 'var(--surface-card-border)' : 'transparent'"
                 style="border-bottom:1px solid var(--surface-card-border);">
              <div class="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                   style="background:var(--brand-primary);color:var(--neutral-700);">
                {{ session.customerName.charAt(0).toUpperCase() }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-medium truncate" style="color:var(--neutral-700);">{{ session.customerName }}</span>
                  <span class="text-xs flex-shrink-0 ml-2" style="color:var(--neutral-500);">{{ formatTime(session.lastMessageAt) }}</span>
                </div>
                <div class="flex items-center gap-2 mt-0.5">
                  <span class="text-xs truncate" style="color:var(--neutral-500);">{{ session.lastMessagePreview }}</span>
                  @if (session.unreadCount > 0) {
                  <span class="text-xs font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
                        style="background:var(--brand-primary);color:var(--neutral-700);min-width:18px;text-align:center;">
                    {{ session.unreadCount }}
                  </span>
                  }
                </div>
              </div>
            </div>
            } @empty {
            <div class="flex items-center justify-center h-full">
              <p class="text-sm" style="color:var(--neutral-500);">Sin chats activos</p>
            </div>
            }
          </div>
        </div>

        <!-- Right panel: chat view -->
        <div class="flex-1 flex flex-col">
          @if (selectedChat(); as chat) {
          <!-- Chat header with collision detection -->
          <div class="flex items-center justify-between px-5 py-3 border-b" style="background:var(--surface-card);border-color:var(--surface-card-border);">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
                   style="background:var(--brand-primary);color:var(--neutral-700);">
                {{ chat.customerName.charAt(0).toUpperCase() }}
              </div>
              <div>
                <p class="text-sm font-medium" style="color:var(--neutral-700);">{{ chat.customerName }}</p>
                <p class="text-xs" style="color:var(--neutral-500);">{{ chat.customerPhone }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <!-- Collision detection: agents reading this chat -->
              @if (chat.agentsReading && chat.agentsReading.length > 0) {
              <div class="flex items-center px-2 py-1 rounded-lg text-xs"
                   style="background:var(--surface-card-border);">
                @for (agent of chat.agentsReading; track agent; let i = $index) {
                <div class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2"
                     [style.border-color]="'var(--brand-primary)'"
                     [style.margin-left]="i === 0 ? '0' : '-4px'"
                     style="background:var(--brand-primary);color:var(--neutral-700);"
                     [title]="agent">
                  {{ agent.charAt(0).toUpperCase() }}
                </div>
                }
                <span class="text-xs ml-1.5" style="color:var(--neutral-500);">viendo</span>
              </div>
              }
              <button (click)="generateSummary()"
                      class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-90 flex items-center gap-1.5"
                      style="background:var(--brand-primary-hover);color:var(--neutral-700);">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
                </svg>
                {{ aiService.isSummarizing() ? 'Resumiendo...' : 'Resumir con IA' }}
              </button>
              <span class="text-xs font-medium px-2 py-1 rounded"
                    [style.background]="chat.status === 'ACTIVE' ? 'var(--brand-success-light)' : 'rgba(237,100,111,0.1)'"
                    [style.color]="chat.status === 'ACTIVE' ? 'var(--brand-success)' : 'var(--brand-error)'">
                {{ chat.status === 'ACTIVE' ? 'Activo' : 'Resuelto' }}
              </span>
            </div>
          </div>

          <!-- AI Summary Alert -->
          @if (showAiSummary() && aiSummary()) {
          <div class="mx-5 mt-3 p-4 rounded-xl text-sm leading-relaxed"
               style="background:rgba(170,131,246,0.12);border:1px solid rgba(170,131,246,0.25);color:var(--brand-primary-light);">
            <div class="flex items-start gap-3">
              <div class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                   style="background:rgba(170,131,246,0.2);">
                <svg class="w-3.5 h-3.5" style="color:var(--brand-primary-hover);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
                </svg>
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-xs font-semibold mb-1" style="color:var(--brand-primary-hover);">Resumen IA</p>
                <p style="color:var(--brand-primary-light);white-space:pre-line;">{{ aiSummary() }}</p>
              </div>
              <button (click)="showAiSummary.set(false)"
                      class="flex-shrink-0 text-xs opacity-60 hover:opacity-100 transition-opacity"
                      style="color:var(--brand-primary-hover);">
                ✕
              </button>
            </div>
          </div>
          }

          <!-- AI Summary Skeleton -->
          @if (aiService.isSummarizing()) {
          <div class="mx-5 mt-3 p-4 rounded-xl" style="background:rgba(170,131,246,0.08);border:1px solid rgba(170,131,246,0.15);">
            <div class="animate-pulse space-y-3">
              <div class="flex items-center gap-2">
                <div class="w-6 h-6 rounded-full" style="background:rgba(170,131,246,0.2);"></div>
                <div class="h-3 w-24 rounded" style="background:rgba(170,131,246,0.15);"></div>
              </div>
              <div class="h-3 w-full rounded" style="background:rgba(170,131,246,0.1);"></div>
              <div class="h-3 w-3/4 rounded" style="background:rgba(170,131,246,0.1);"></div>
              <div class="h-3 w-1/2 rounded" style="background:rgba(170,131,246,0.1);"></div>
            </div>
          </div>
          }

          <!-- Messages -->
          <div #messageContainer class="flex-1 overflow-y-auto p-5 space-y-3" style="scroll-behavior:smooth;">
            @for (msg of service.messages(); track msg.id) {
            <div class="flex" [class.justify-end]="msg.direction === 'OUTBOUND'" [class.justify-start]="msg.direction !== 'OUTBOUND'">
              <div class="max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
                   [style.background]="msg.direction === 'OUTBOUND' ? 'var(--brand-primary)' : 'var(--surface-card)'"
                   [style.color]="msg.direction === 'OUTBOUND' ? 'var(--neutral-700)' : 'var(--neutral-500)'"
                   [style.border-bottom-right-radius]="msg.direction === 'OUTBOUND' ? '4px' : 'var(--radius-2xl)'"
                   [style.border-bottom-left-radius]="msg.direction !== 'OUTBOUND' ? '4px' : 'var(--radius-2xl)'">
                @if (msg.content) {
                <p>{{ msg.content }}</p>
                }
                @if (msg.mediaUrl) {
                <div class="mt-1">
                  @if (msg.mediaType === 'IMAGE') {
                  <img [src]="msg.mediaUrl" class="rounded-lg max-w-full max-h-64 cursor-pointer"
                       (click)="previewMedia(msg.mediaUrl)" style="object-fit:cover;">
                  } @else {
                  <a [href]="msg.mediaUrl" target="_blank"
                     class="inline-flex items-center gap-2 text-xs underline"
                     style="color:var(--brand-primary);">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                    </svg>
                    {{ msg.mediaType }}
                  </a>
                  }
                </div>
                }
                <p class="text-[10px] mt-1 opacity-60 text-right">{{ formatTime(msg.createdAt) }}</p>
              </div>
            </div>
            } @empty {
            <div class="flex items-center justify-center h-full">
              <p class="text-sm" style="color:var(--neutral-500);">Selecciona un chat para ver los mensajes</p>
            </div>
            }
          </div>

          <!-- Input -->
          <div class="px-4 py-3 border-t" style="background:var(--surface-card);border-color:var(--surface-card-border);">
            <form (ngSubmit)="sendMessage()" class="flex items-center gap-3">
              <input [(ngModel)]="newMessage" name="message"
                     class="flex-1 px-4 py-2.5 rounded-lg text-sm focus:outline-none"
                     style="background:var(--surface-card);border:1px solid var(--surface-card-border);color:var(--neutral-700);"
                     placeholder="Escribe un mensaje...">
              <button type="submit" [disabled]="!newMessage.trim()"
                      class="px-4 py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-40 hover:opacity-90"
                      style="background:var(--brand-primary);color:var(--neutral-700);">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
                </svg>
              </button>
            </form>
          </div>
          } @else {
          <div class="flex-1 flex items-center justify-center">
            <div class="text-center">
              <div class="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                   style="background:var(--surface-card);">
                <svg class="w-8 h-8" style="color:var(--neutral-500);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                </svg>
              </div>
              <p class="text-sm font-medium" style="color:var(--neutral-500);">Selecciona un chat</p>
              <p class="text-xs mt-1" style="color:var(--neutral-400);">Elige una conversación de la lista izquierda</p>
            </div>
          </div>
          }
        </div>
      </div>
    </div>
  `
})
export class UnifiedInboxComponent implements OnInit, OnDestroy {
  service = inject(ChatService);
  aiService = inject(AiService);

  selectedChatId = signal<string | null>(null);
  aiSummary = signal<string | null>(null);
  showAiSummary = signal(false);
  selectedChat = signal<ChatSession | null>(null);
  newMessage = '';
  searchTerm = '';
  filteredSessions = signal<ChatSession[]>([]);
  wsConnected = false;
  currentAgent = 'Agente';
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  private sessionsWatcher = effect(() => {
    this.filteredSessions.set(this.service.sessions());
  });

  private messagesWatcher = effect(() => {
    this.service.messages();
    setTimeout(() => {
      const el = document.querySelector('[style*="scroll-behavior"]');
      if (el) el.scrollTop = el.scrollHeight;
    }, 50);
  });

  private eventWatcher = effect(() => {
    this.service.activeEvent();
    const sessions = this.service.sessions();
    const active = this.selectedChat();
    if (active) {
      const updated = sessions.find(s => s.chatId === active.chatId);
      if (updated) this.selectedChat.set(updated);
    }
  });

  ngOnInit(): void {
    this.service.fetchSessions().subscribe();
    this.service.connectWebSocket();
    this.service.connectPresence();

    const user = localStorage.getItem('username');
    if (user) this.currentAgent = user;
  }

  ngOnDestroy(): void {
    this.service.disconnectWebSocket();
    this.stopHeartbeat();
    const current = this.selectedChatId();
    if (current) {
      this.service.leavePresence(current, this.currentAgent).subscribe();
    }
  }

  selectChat(session: ChatSession): void {
    const prevId = this.selectedChatId();

    this.selectedChatId.set(session.chatId);
    this.selectedChat.set(session);
    this.service.fetchMessages(session.chatId).subscribe();

    this.service.markAsRead(session.chatId, this.currentAgent).subscribe();

    if (prevId && prevId !== session.chatId) {
      this.service.leavePresence(prevId, this.currentAgent).subscribe();
    }

    this.service.joinPresence(session.chatId, this.currentAgent).subscribe();
    this.startHeartbeat(session.chatId);
  }

  sendMessage(): void {
    const content = this.newMessage.trim();
    if (!content || !this.selectedChat()) return;

    const chatId = this.selectedChat()!.chatId;
    this.service.sendMessage(chatId, content).subscribe({
      next: () => {
        this.newMessage = '';
      }
    });
  }

  filterSessions(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredSessions.set(
      this.service.sessions().filter(s =>
        s.customerName.toLowerCase().includes(term) ||
        s.customerPhone.includes(term)
      )
    );
  }

  formatTime(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 86400000) {
      return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' });
  }

  generateSummary(): void {
    const chat = this.selectedChat();
    if (!chat) return;

    this.aiService.summarize(chat.chatId).subscribe({
      next: (res) => {
        this.aiSummary.set(res.summary);
        this.showAiSummary.set(true);
      },
      error: () => {
        this.aiSummary.set('No se pudo generar el resumen en este momento.');
        this.showAiSummary.set(true);
      }
    });
  }

  previewMedia(url: string): void {
    window.open(url, '_blank');
  }

  private startHeartbeat(chatId: string): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      this.service.heartbeatPresence(chatId, this.currentAgent).subscribe();
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }
}
