import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UserTicketService, UserTicket, TicketResponse, TicketAttachment } from '../../services/user-ticket.service';
import { AgentTicketService } from '../../services/agent-ticket.service';

@Component({
  selector: 'app-user-ticket-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container">
      <button (click)="goBack()" class="back-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
        Volver a mis tickets
      </button>

      @if (loading()) {
        <div class="loading-state">
          <div class="spinner"></div>
          <p>Cargando ticket...</p>
        </div>
      } @else if (ticket(); as t) {
        <div class="detail-card">
          <!-- Header -->
          <div class="detail-header">
            <div>
              <div class="detail-title-row">
                <h1 class="detail-title">{{ t.title }}</h1>
                <span class="detail-id">#{{ ticketId }}</span>
              </div>
              <div class="detail-meta">
                <span class="st-badge"
                  [class.st-open]="t.status==='OPEN'"
                  [class.st-progress]="t.status==='IN_PROGRESS'"
                  [class.st-pending]="t.status==='PENDING_INFO'"
                  [class.st-resolved]="t.status==='RESOLVED'"
                  [class.st-closed]="t.status==='CLOSED'"
                  [class.st-urgent]="t.status==='URGENT'">{{ statusLabel(t.status) }}</span>
                <span class="pri-badge"
                  [class.pri-low]="t.priority==='LOW'"
                  [class.pri-medium]="t.priority==='MEDIUM'"
                  [class.pri-high]="t.priority==='HIGH'"
                  [class.pri-critical]="t.priority==='CRITICAL'">{{ priorityLabel(t.priority) }}</span>
                @if (t.assigned_to) {
                  <span class="assignee-badge">Asignado: {{ agentName(t.assigned_to) }}</span>
                }
                @if (t.sla_deadline) {
                  <span class="sla-badge" [class.sla-overdue]="isOverdue(t.sla_deadline)" [class.sla-urgent]="isUrgent(t.sla_deadline)">
                    <span class="sla-dot"></span>
                    {{ deadlineLabel(t.sla_deadline) }}
                  </span>
                }
                <span class="date-badge">{{ formatDate(t.created_at) }}</span>
              </div>
            </div>
          </div>

          <!-- Info grid -->
          <div class="info-grid">
            <div class="info-cell">
              <span class="info-label">Estado</span>
              <span class="info-value" [style.color]="statusColor(t.status)">{{ statusLabel(t.status) }}</span>
            </div>
            <div class="info-cell">
              <span class="info-label">Prioridad</span>
              <span class="info-value" [style.color]="priorityColor(t.priority)">{{ priorityLabel(t.priority) }}</span>
            </div>
            <div class="info-cell">
              <span class="info-label">Tipo</span>
              <span class="info-value">{{ t.type || 'GENERAL' }}</span>
            </div>
            <div class="info-cell">
              <span class="info-label">Asignado</span>
                  <span class="info-value">{{ agentName(t.assigned_to) }}</span>
            </div>
            @if (t.sla_deadline) {
              <div class="info-cell">
                <span class="info-label">Vence SLA</span>
                <span class="info-value" [style.color]="deadlineColor(t.sla_deadline)">{{ deadlineLabel(t.sla_deadline) }}</span>
              </div>
            }
          </div>

          <!-- Description -->
          @if (t.description) {
            <div class="section">
              <span class="section-label">Descripción</span>
              <p class="desc-text">{{ t.description }}</p>
            </div>
          }

          <!-- Attachments -->
          @if (attachments().length > 0) {
            <div class="section">
              <span class="section-label">Archivos adjuntos ({{ attachments().length }})</span>
              <div class="attachment-grid">
                @for (a of attachments(); track a.id) {
                  @if (a.mimeType.startsWith('image/')) {
                    <div class="attachment-item" (click)="previewImage(a.filePath)">
                      <img [src]="a.filePath" class="attachment-img">
                    </div>
                  } @else {
                    <a [href]="a.filePath" target="_blank" class="attachment-file">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                      </svg>
                      {{ a.fileName }}
                    </a>
                  }
                }
              </div>
            </div>
          }

          <!-- Conversation -->
          <div class="section">
            <span class="section-label">Conversación ({{ responses().length }})</span>
            <div class="conv-list">
              @for (r of responses(); track r.id) {
                <div class="conv-bubble" [class.bubble-user]="r.authorRole === 'USER'" [class.bubble-agent]="r.authorRole !== 'USER'">
                  <div class="bubble-header">
                    <span class="bubble-author">{{ r.authorRole === 'USER' ? 'Tú' : r.author }}</span>
                    <span class="bubble-time">{{ formatTime(r.createdAt) }}</span>
                  </div>
                  <p class="bubble-text">{{ r.content }}</p>
                </div>
              } @empty {
                <div class="conv-empty">Sin respuestas aún</div>
              }
            </div>
          </div>

          <!-- Response form -->
          <div class="section">
            <span class="section-label">Agregar respuesta</span>
            <textarea [(ngModel)]="newResponse" rows="3" class="response-input" placeholder="Escribe tu mensaje..."></textarea>
            <div class="response-actions">
              <button (click)="sendResponse()" [disabled]="!newResponse.trim() || sending()" class="btn-send">
                @if (sending()) {
                  <span class="spinner-sm"></span>
                  Enviando...
                } @else {
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                  Enviar
                }
              </button>
              <label class="btn-attach">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/>
                </svg>
                Adjuntar
                <input type="file" accept="image/*" (change)="uploadFile($event)" class="hidden">
              </label>
              @if (uploading()) {
                <span class="uploading-text">Subiendo...</span>
              }
              @if (uploadedUrl()) {
                <span class="upload-badge">Imagen adjuntada</span>
                <button (click)="uploadedUrl.set(null)" class="upload-remove">&times;</button>
              }
            </div>
          </div>
        </div>
      } @else {
        <div class="error-state">Ticket no encontrado</div>
      }

      @if (previewUrl()) {
        <div class="preview-overlay" (click)="previewUrl.set(null)">
          <img [src]="previewUrl()" class="preview-img">
        </div>
      }
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&display=swap');
    :host {
      --c-bg: #f6f7fb;
      --c-surface: #ffffff;
      --c-border: rgba(0,0,0,0.06);
      --c-text: #1a1a2e;
      --c-muted: #8b8fa3;
      --c-primary: #6366f1;
      --c-primary-light: rgba(99,102,241,0.1);
      --c-success: #16a34a;
      --c-error: #dc2626;
      --c-warning: #f59e0b;
      --font-display: 'Fraunces', Georgia, serif;
      --font-body: 'DM Sans', system-ui, sans-serif;
      --radius-sm: 8px;
      --radius-md: 12px;
      --shadow-sm: 0 1px 3px rgba(0,0,0,0.04);
      --shadow-md: 0 4px 14px rgba(0,0,0,0.06);
    }
    .page-container {
      padding: 28px 32px;
      max-width: 720px;
      font-family: var(--font-body);
      color: var(--c-text);
    }
    .back-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border: 1.5px solid var(--c-border);
      border-radius: var(--radius-sm);
      background: var(--c-surface);
      font-size: 13px;
      font-weight: 500;
      font-family: var(--font-body);
      color: var(--c-muted);
      cursor: pointer;
      margin-bottom: 20px;
      transition: background 0.15s, border-color 0.15s, color 0.15s;
    }
    .back-btn:hover {
      background: var(--c-primary-light);
      border-color: var(--c-primary);
      color: var(--c-primary);
    }
    .loading-state, .error-state {
      text-align: center;
      padding: 60px 20px;
      color: var(--c-muted);
      font-size: 14px;
    }
    .error-state { color: var(--c-error); }
    .spinner {
      width: 28px; height: 28px;
      border: 3px solid var(--c-border);
      border-top-color: var(--c-primary);
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
      margin: 0 auto 12px;
    }
    .spinner-sm {
      display: inline-block;
      width: 14px; height: 14px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
      vertical-align: middle;
      margin-right: 4px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .detail-card {
      background: var(--c-surface);
      border: 1px solid var(--c-border);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-md);
      overflow: hidden;
    }
    .detail-header {
      padding: 24px 24px 0;
    }
    .detail-title-row {
      display: flex;
      align-items: baseline;
      gap: 12px;
      margin-bottom: 10px;
    }
    .detail-title {
      font-family: var(--font-display);
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--c-text);
      margin: 0;
    }
    .detail-id {
      font-size: 13px;
      font-weight: 600;
      color: var(--c-primary);
      flex-shrink: 0;
    }
    .detail-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .st-badge, .pri-badge, .assignee-badge, .sla-badge, .date-badge {
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 100px;
    }
    .st-open { background: rgba(245,158,11,0.12); color: var(--c-warning); }
    .st-progress { background: rgba(99,102,241,0.12); color: var(--c-primary); }
    .st-pending { background: rgba(245,158,11,0.12); color: var(--c-warning); }
    .st-resolved { background: rgba(22,163,74,0.12); color: var(--c-success); }
    .st-closed { background: rgba(139,143,163,0.12); color: var(--c-muted); }
    .st-urgent { background: rgba(220,38,38,0.12); color: var(--c-error); }
    .pri-low { background: rgba(139,143,163,0.12); color: var(--c-muted); }
    .pri-medium { background: rgba(245,158,11,0.12); color: var(--c-warning); }
    .pri-high { background: rgba(245,158,11,0.15); color: #d97706; }
    .pri-critical { background: rgba(220,38,38,0.12); color: var(--c-error); }
    .assignee-badge { background: var(--c-primary-light); color: var(--c-primary); }
    .sla-badge { background: rgba(22,163,74,0.12); color: var(--c-success); }
    .sla-badge.sla-overdue { background: rgba(220,38,38,0.12); color: var(--c-error); }
    .sla-badge.sla-urgent { background: rgba(245,158,11,0.12); color: var(--c-warning); }
    .sla-dot {
      width: 6px; height: 6px;
      border-radius: 50%;
      display: inline-block;
      margin-right: 4px;
      vertical-align: middle;
      background: currentColor;
    }
    .date-badge { background: rgba(139,143,163,0.1); color: var(--c-muted); }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 16px;
      padding: 20px 24px;
      border-bottom: 1px solid var(--c-border);
    }
    .info-cell {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .info-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--c-muted);
    }
    .info-value {
      font-size: 13px;
      font-weight: 500;
      color: var(--c-text);
    }
    .section {
      padding: 20px 24px;
      border-bottom: 1px solid var(--c-border);
    }
    .section:last-child { border-bottom: none; }
    .section-label {
      display: block;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--c-muted);
      margin-bottom: 12px;
    }
    .desc-text {
      font-size: 13px;
      line-height: 1.7;
      color: var(--c-text);
      margin: 0;
      white-space: pre-wrap;
    }
    .attachment-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .attachment-item {
      border-radius: var(--radius-sm);
      overflow: hidden;
      cursor: pointer;
    }
    .attachment-img {
      width: 100%;
      height: 100px;
      object-fit: cover;
      transition: opacity 0.2s;
    }
    .attachment-img:hover { opacity: 0.85; }
    .attachment-file {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      background: var(--c-primary-light);
      font-size: 12px;
      color: var(--c-primary);
      text-decoration: none;
      transition: opacity 0.2s;
    }
    .attachment-file:hover { opacity: 0.85; }
    .conv-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .conv-bubble {
      max-width: 80%;
      padding: 12px 16px;
      border-radius: 16px;
      font-size: 13px;
      line-height: 1.5;
    }
    .bubble-user {
      background: var(--c-primary);
      color: white;
      align-self: flex-end;
      border-bottom-right-radius: 4px;
    }
    .bubble-agent {
      background: var(--c-primary-light);
      color: var(--c-text);
      align-self: flex-start;
      border-bottom-left-radius: 4px;
    }
    .bubble-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
    .bubble-author {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.8;
    }
    .bubble-time {
      font-size: 10px;
      opacity: 0.6;
    }
    .bubble-text { margin: 0; }
    .conv-empty {
      text-align: center;
      padding: 20px;
      color: var(--c-muted);
      font-size: 13px;
    }
    .response-input {
      width: 100%;
      padding: 12px 14px;
      border: 1.5px solid var(--c-border);
      border-radius: var(--radius-sm);
      font-size: 13px;
      font-family: var(--font-body);
      color: var(--c-text);
      background: var(--c-surface);
      outline: none;
      resize: vertical;
      box-sizing: border-box;
      transition: border-color 0.2s;
    }
    .response-input:focus {
      border-color: var(--c-primary);
    }
    .response-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 12px;
    }
    .btn-send {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 18px;
      border: none;
      border-radius: var(--radius-sm);
      background: var(--c-primary);
      color: white;
      font-size: 13px;
      font-weight: 600;
      font-family: var(--font-body);
      cursor: pointer;
      transition: opacity 0.2s;
    }
    .btn-send:hover:not(:disabled) { opacity: 0.9; }
    .btn-send:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-attach {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 14px;
      border: 1.5px solid var(--c-border);
      border-radius: var(--radius-sm);
      background: var(--c-surface);
      font-size: 12px;
      font-weight: 500;
      font-family: var(--font-body);
      color: var(--c-muted);
      cursor: pointer;
      transition: border-color 0.2s, color 0.2s;
    }
    .btn-attach:hover {
      border-color: var(--c-primary);
      color: var(--c-primary);
    }
    .hidden { display: none; }
    .uploading-text { font-size: 12px; color: var(--c-muted); }
    .upload-badge {
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      background: var(--c-primary-light);
      font-size: 12px;
      color: var(--c-primary);
      font-weight: 500;
    }
    .upload-remove {
      background: none;
      border: 1.5px solid var(--c-border);
      border-radius: 50%;
      width: 22px;
      height: 22px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      color: var(--c-error);
      cursor: pointer;
    }
    .preview-overlay {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0,0,0,0.85);
      padding: 24px;
    }
    .preview-img {
      max-width: 100%;
      max-height: 100%;
      border-radius: var(--radius-sm);
      object-fit: contain;
    }
  `]
})
export class UserTicketDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(UserTicketService);
  private agentService = inject(AgentTicketService);

  ticketId = 0;
  ticket = signal<any | null>(null);
  responses = signal<TicketResponse[]>([]);
  attachments = signal<TicketAttachment[]>([]);
  loading = signal(true);
  newResponse = '';
  sending = signal(false);
  uploading = signal(false);
  uploadedUrl = signal<string | null>(null);
  previewUrl = signal<string | null>(null);
  agents = signal<{ username: string; email: string; nombre: string }[]>([]);

  nameMap = computed(() => {
    const map = new Map<string, string>();
    for (const a of this.agents()) {
      map.set(a.username, a.nombre);
    }
    return map;
  });

  ngOnInit(): void {
    this.ticketId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadTicket();
    this.agentService.listAgents().subscribe({
      next: data => this.agents.set(data)
    });
  }

  agentName(username: string | null | undefined): string {
    if (!username) return 'Sin asignar';
    return this.nameMap().get(username) || username.split('@')[0] || username;
  }

  loadTicket(): void {
    this.loading.set(true);
    this.service.getTicket(this.ticketId).subscribe({
      next: t => {
        this.ticket.set(t);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
    this.service.getResponses(this.ticketId).subscribe(r => this.responses.set(r));
    this.service.getAttachments(this.ticketId).subscribe(a => this.attachments.set(a));
  }

  sendResponse(): void {
    if (!this.newResponse.trim()) return;
    this.sending.set(true);
    this.service.addResponse(this.ticketId, this.newResponse).subscribe({
      next: r => {
        this.responses.update(list => [...list, r]);
        this.newResponse = '';
        this.sending.set(false);
        this.service.getTicket(this.ticketId).subscribe(t => this.ticket.set(t));
      },
      error: () => this.sending.set(false)
    });
  }

  uploadFile(event: any): void {
    const file = event.target?.files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.service.uploadAttachment(this.ticketId, file).subscribe({
      next: a => {
        this.attachments.update(list => [...list, a]);
        this.uploadedUrl.set(a.filePath);
        this.uploading.set(false);
      },
      error: () => this.uploading.set(false)
    });
  }

  goBack(): void {
    this.router.navigate(['/mis-tickets']);
  }

  previewImage(url: string): void {
    this.previewUrl.set(url);
  }

  statusLabel(s: string): string {
    const map: Record<string, string> = { OPEN: 'Abierto', IN_PROGRESS: 'En progreso', PENDING_INFO: 'Esperando info', RESOLVED: 'Resuelto', CLOSED: 'Cerrado', URGENT: 'Urgente' };
    return map[s] || s;
  }

  priorityLabel(p: string): string {
    const map: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', CRITICAL: 'Urgente' };
    return map[p] || p;
  }

  formatDate(iso: string): string {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  formatTime(iso: string): string {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  }

  deadlineLabel(iso: string): string {
    if (!iso) return '';
    const diff = new Date(iso).getTime() - Date.now();
    if (diff < 0) return 'SLA Vencido';
    const d = new Date(iso);
    return 'Vence: ' + d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  deadlineBg(iso: string): string {
    if (!iso) return 'transparent';
    const diff = new Date(iso).getTime() - Date.now();
    if (diff < 0) return 'rgba(237,100,111,0.15)';
    const hours = diff / 3600000;
    if (hours < 4) return 'rgba(255,193,7,0.15)';
    return 'var(--brand-success-light)';
  }

  deadlineColor(iso: string): string {
    if (!iso) return 'var(--c-muted)';
    const diff = new Date(iso).getTime() - Date.now();
    if (diff < 0) return 'var(--c-error)';
    const hours = diff / 3600000;
    if (hours < 4) return 'var(--c-warning)';
    return 'var(--c-success)';
  }

  statusColor(s: string): string {
    const m: Record<string, string> = {
      OPEN: 'var(--c-warning)',
      IN_PROGRESS: 'var(--c-primary)',
      PENDING_INFO: 'var(--c-warning)',
      RESOLVED: 'var(--c-success)',
      CLOSED: 'var(--c-muted)',
      URGENT: 'var(--c-error)',
    };
    return m[s] || 'var(--c-muted)';
  }

  priorityColor(p: string): string {
    const m: Record<string, string> = {
      LOW: 'var(--c-muted)',
      MEDIUM: 'var(--c-warning)',
      HIGH: '#d97706',
      CRITICAL: 'var(--c-error)',
    };
    return m[p] || 'var(--c-muted)';
  }

  isOverdue(iso: string): boolean {
    return !!iso && new Date(iso).getTime() < Date.now();
  }

  isUrgent(iso: string): boolean {
    if (!iso) return false;
    const diff = new Date(iso).getTime() - Date.now();
    return diff > 0 && diff < 14400000;
  }

  formatSlaDeadline(iso: string): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-MX', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }
}
