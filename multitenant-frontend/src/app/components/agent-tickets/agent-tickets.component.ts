import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { AgentTicketService, AgentTicket } from '../../services/agent-ticket.service';
import { TicketResponse } from '../../services/user-ticket.service';

@Component({
  selector: 'app-agent-tickets',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="root">
      <!-- Background -->
      <div class="bg-glow"></div>

      <!-- Header -->
      <header class="topbar">
        <div class="topbar-left">
          <div class="topbar-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
          </div>
          <h1 class="topbar-title">Mis Tickets</h1>
          <span class="topbar-badge">{{ assignedTickets().length }} asignados</span>
        </div>
        @if (selectedTicket() && !listVisible()) {
          <button (click)="listVisible.set(true)" class="btn-back lg-hidden">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
        }
      </header>

      <div class="panels">
        <!-- Left: ticket list -->
        <aside class="panel-list" [class.hidden-mobile]="selectedTicket() && !listVisible()">
          <div class="panel-list-inner">
            <!-- Filters -->
            <div class="filters">
              <div class="search-wrap">
                <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input [(ngModel)]="searchTerm" (input)="onSearch()"
                  class="search-input" placeholder="Buscar tickets..." />
              </div>
              <div class="filter-row">
                <select [(ngModel)]="statusFilter" (change)="onFilterChange()" class="filter-select">
                  <option value="">Todos los estados</option>
                  <option value="OPEN">Abierto</option>
                  <option value="IN_PROGRESS">En progreso</option>
                  <option value="PENDING_INFO">Esperando info</option>
                  <option value="RESOLVED">Resuelto</option>
                  <option value="CLOSED">Cerrado</option>
                  <option value="URGENT">Urgente</option>
                </select>
                <select [(ngModel)]="assignFilter" (change)="onFilterChange()" class="filter-select">
                  <option value="mine">Mis tickets</option>
                  <option value="unassigned">Sin asignar</option>
                  <option value="all">Todos</option>
                </select>
              </div>
            </div>

            <!-- Ticket list -->
            <div class="ticket-scroll">
              @for (t of filteredTickets(); track t.id) {
                <div class="ticket-item" (click)="selectTicket(t)"
                  [class.ticket-item--active]="selectedTicket()?.id === t.id">
                  <div class="ticket-priority"
                    [style.background]="priorityColorBorder(t.priority)"></div>
                  <div class="ticket-body">
                    <div class="ticket-head">
                      <span class="ticket-title">{{ t.title }}</span>
                      <span class="ticket-status"
                        [class.st-open]="t.status==='OPEN'"
                        [class.st-progress]="t.status==='IN_PROGRESS'"
                        [class.st-pending]="t.status==='PENDING_INFO'"
                        [class.st-resolved]="t.status==='RESOLVED'"
                        [class.st-closed]="t.status==='CLOSED'"
                        [class.st-urgent]="t.status==='URGENT'">
                        {{ statusLabel(t.status) }}
                      </span>
                    </div>
                    @if (t.description) {
                      <p class="ticket-desc">{{ t.description }}</p>
                    }
                    <div class="ticket-meta">
                      <span class="meta-priority"
                        [class.mp-low]="t.priority==='LOW'"
                        [class.mp-medium]="t.priority==='MEDIUM'"
                        [class.mp-high]="t.priority==='HIGH'"
                        [class.mp-critical]="t.priority==='CRITICAL'">
                        {{ priorityLabel(t.priority) }}
                      </span>
                      <span class="meta-date">{{ formatDate(t.created_at) }}</span>
                      @if (t.sla_deadline) {
                        <span class="meta-sla" [style.color]="deadlineColor(t.sla_deadline)">
                          {{ formatSlaDeadline(t.sla_deadline) }}
                        </span>
                      }
                    </div>
                  </div>
                  @if (!t.assigned_to) {
                    <div class="ticket-unassign">Sin asignar</div>
                  }
                </div>
              } @empty {
                <div class="empty-list">
                  <div class="empty-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                    </svg>
                  </div>
                  <p class="empty-text">No se encontraron tickets</p>
                </div>
              }
            </div>
          </div>
        </aside>

        <!-- Right: ticket detail -->
        <section class="panel-detail" [class.hidden-mobile]="!selectedTicket() || listVisible()">
          @if (selectedTicket(); as t) {
            <div class="detail-scroll">
              <!-- Header -->
              <div class="detail-header">
                <button (click)="listVisible.set(true)" class="btn-back-mobile lg-hidden">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="15 18 9 12 15 6"/>
                  </svg>
                </button>
                <div class="detail-title-row">
                  <div class="detail-avatar">{{ t.title.charAt(0).toUpperCase() }}</div>
                  <h1 class="detail-title">#{{ t.id }}</h1>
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
                  <span class="assignee-badge">{{ agentName(t.assigned_to) }}</span>
                  @if (t.sla_deadline) {
                    <span class="sla-badge" [class.sla-overdue]="isOverdue(t.sla_deadline)" [class.sla-urgent]="isUrgent(t.sla_deadline)">
                      <span class="sla-dot"></span>
                      {{ formatDeadline(t.sla_deadline) }}
                    </span>
                  }
                  <span class="date-badge">{{ formatDate(t.created_at) }}</span>
                </div>
                <p class="detail-creator">{{ t.created_by }}</p>
              </div>

              <!-- Actions -->
              <div class="detail-actions">
                @if (!t.assigned_to) {
                  <button (click)="takeTicket(t)" class="act-btn act-btn--primary">
                    Tomar Ticket
                  </button>
                } @else if (t.assigned_to === currentUser()) {
                  <select (change)="reassignTicket($event, t)" class="act-select">
                    <option value="" disabled selected>Reasignar</option>
                    @for (a of agents(); track a.username) {
                      <option [value]="a.username">{{ a.nombre || a.username.split('@')[0] || a.username }}</option>
                    }
                  </select>
                }
                <select (change)="updateStatus($event, t.id)" [value]="t.status" class="act-select">
                  <option value="OPEN">Abierto</option>
                  <option value="IN_PROGRESS">En progreso</option>
                  <option value="PENDING_INFO">Esperando info</option>
                  <option value="RESOLVED">Resuelto</option>
                  <option value="CLOSED">Cerrado</option>
                  <option value="URGENT">Urgente</option>
                </select>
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
                  <span class="info-label">Fuente</span>
                  <span class="info-value">{{ t.source || '—' }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-label">Asignado</span>
                  <span class="info-value">{{ agentName(t.assigned_to) }}</span>
                </div>
                @if (t.sla_deadline) {
                  <div class="info-cell">
                    <span class="info-label">Vence SLA</span>
                    <span class="info-value" [style.color]="deadlineColor(t.sla_deadline)">{{ formatDeadline(t.sla_deadline) }}</span>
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

              <!-- Conversation -->
              <div class="section">
                <span class="section-label">Conversación ({{ responses().length }})</span>
                <div class="conv-list">
                  @for (r of responses(); track r.id) {
                    <div class="conv-bubble" [class.bubble-user]="r.authorRole === 'AGENT'"
                      [class.bubble-agent]="r.authorRole !== 'AGENT'">
                      <div class="bubble-header">
                        <span class="bubble-author">{{ r.author }}</span>
                        <span class="bubble-time">{{ formatDate(r.createdAt) }}</span>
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
                  <button (click)="sendResponse()" [disabled]="!newResponse().trim() || sending()" class="btn-send">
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
                  <button (click)="requestInfo()" [disabled]="!newResponse().trim() || sending()" class="btn-request">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>
                    </svg>
                    Solicitar info
                  </button>
                </div>
              </div>
            </div>

          } @else {
            <div class="detail-empty">
              <div class="de-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <p class="de-text">Selecciona un ticket para ver su detalle</p>
            </div>
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&display=swap');

    :host {
      --font-display: 'Fraunces', Georgia, serif;
      --font-body: 'DM Sans', system-ui, sans-serif;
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
      --radius-sm: 8px;
      --radius-md: 12px;
      --shadow-sm: 0 1px 3px rgba(0,0,0,0.04);
      --shadow-md: 0 4px 14px rgba(0,0,0,0.06);
    }

    .root {
      position: relative;
      height: 100%;
      display: flex;
      flex-direction: column;
      font-family: var(--font-body);
      background: var(--c-bg);
    }

    .bg-glow {
      position: fixed; inset: 0; pointer-events: none;
      background: radial-gradient(ellipse 70% 40% at 30% 0%, rgba(99,102,241,0.05) 0%, transparent 100%);
    }

    /* Topbar */
    .topbar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 20px; flex-shrink: 0;
      background: var(--c-surface);
      border-bottom: 1px solid var(--c-border);
      position: relative; z-index: 2;
    }

    .topbar-left { display: flex; align-items: center; gap: 12px; }

    .topbar-icon {
      width: 36px; height: 36px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, var(--c-primary), #8b5cf6);
      color: #fff; flex-shrink: 0;
      box-shadow: 0 3px 10px rgba(99,102,241,0.25);
    }

    .topbar-title {
      font-family: var(--font-display); font-weight: 600;
      font-size: 20px; color: var(--c-text); margin: 0;
    }

    .topbar-badge {
      font-size: 11px; font-weight: 600; padding: 3px 10px;
      border-radius: 20px; background: var(--c-primary-light);
      color: var(--c-primary);
    }

    .btn-back {
      display: flex; align-items: center; justify-content: center;
      width: 34px; height: 34px; border-radius: var(--radius-sm);
      background: transparent; border: 1px solid var(--c-border);
      color: var(--c-muted); cursor: pointer;
      transition: all 0.2s;
    }
    .btn-back:hover { background: var(--c-primary-light); color: var(--c-primary); border-color: transparent; }

    /* Panels layout */
    .panels {
      flex: 1; display: flex; overflow: hidden;
      position: relative; z-index: 1;
    }

    /* Left panel */
    .panel-list {
      width: 380px; max-width: 100%; flex-shrink: 0; display: flex; flex-direction: column;
      border-right: 1px solid var(--c-border);
      background: var(--c-surface);
    }

    .panel-list-inner {
      display: flex; flex-direction: column; height: 100%;
    }

    .filters { padding: 14px 16px 10px; display: flex; flex-direction: column; gap: 10px; }

    .search-wrap {
      position: relative; display: flex; align-items: center;
    }

    .search-icon {
      position: absolute; left: 12px; color: var(--c-muted); pointer-events: none;
    }

    .search-input {
      width: 100%; padding: 9px 12px 9px 36px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--c-border);
      background: var(--c-bg);
      font-family: var(--font-body); font-size: 13px;
      color: var(--c-text); outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .search-input:focus {
      border-color: var(--c-primary);
      box-shadow: 0 0 0 3px var(--c-primary-light);
    }
    .search-input::placeholder { color: var(--c-muted); }

    .filter-row { display: flex; gap: 8px; }

    .filter-select {
      flex: 1; padding: 7px 10px; border-radius: var(--radius-sm);
      border: 1px solid var(--c-border);
      background: var(--c-bg); font-family: var(--font-body);
      font-size: 12px; color: var(--c-text); outline: none; cursor: pointer;
    }
    .filter-select:focus { border-color: var(--c-primary); }

    .ticket-scroll { flex: 1; overflow-y: auto; padding: 4px 0 8px; }

    .ticket-item {
      display: flex; align-items: stretch; gap: 0;
      margin: 0 8px 4px; border-radius: var(--radius-md);
      cursor: pointer; transition: all 0.2s;
      background: transparent; overflow: hidden;
      border: 1px solid transparent;
    }
    .ticket-item:hover { background: var(--c-bg); border-color: var(--c-border); }
    .ticket-item--active {
      background: var(--c-primary-light) !important;
      border-color: rgba(99,102,241,0.2) !important;
    }

    .ticket-priority { width: 4px; flex-shrink: 0; border-radius: 4px 0 0 4px; }

    .ticket-body { flex: 1; min-width: 0; padding: 11px 12px 11px 10px; }

    .ticket-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 2px; }

    .ticket-title {
      font-size: 13px; font-weight: 600; color: var(--c-text);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      flex: 1; min-width: 0;
    }

    .ticket-status {
      font-size: 10px; font-weight: 600; padding: 2px 8px;
      border-radius: 20px; white-space: nowrap;
      flex-shrink: 0;
    }
    .st-open { background: rgba(99,102,241,0.1); color: var(--c-primary); }
    .st-progress { background: rgba(245,158,11,0.1); color: #d97706; }
    .st-pending { background: rgba(168,85,247,0.1); color: #9333ea; }
    .st-resolved { background: rgba(16,185,129,0.1); color: #059669; }
    .st-closed { background: rgba(160,174,192,0.12); color: #64748b; }
    .st-urgent { background: rgba(239,68,68,0.1); color: #dc2626; }

    .ticket-desc {
      font-size: 12px; color: var(--c-muted); margin: 2px 0 6px;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }

    .ticket-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0; }

    .meta-priority {
      font-size: 10px; font-weight: 700; padding: 1px 6px;
      border-radius: 4px; text-transform: uppercase; letter-spacing: 0.04em;
    }
    .mp-low { background: rgba(160,174,192,0.12); color: #64748b; }
    .mp-medium { background: rgba(245,158,11,0.12); color: #b45309; }
    .mp-high { background: rgba(249,115,22,0.12); color: #c2410c; }
    .mp-critical { background: rgba(239,68,68,0.12); color: #b91c1c; }

    .meta-date { font-size: 11px; color: var(--c-muted); }
    .meta-sla { font-size: 11px; font-weight: 600; white-space: nowrap; }

    .ticket-unassign {
      display: flex; align-items: center;
      font-size: 10px; font-weight: 600; padding: 0 12px;
      color: #d97706; white-space: nowrap;
    }

    .empty-list {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 48px 24px;
    }

    .empty-icon {
      width: 48px; height: 48px; border-radius: 16px;
      display: flex; align-items: center; justify-content: center;
      background: var(--c-bg); color: var(--c-muted); margin-bottom: 12px;
    }

    .empty-text { font-size: 13px; color: var(--c-muted); margin: 0; }

    /* Right panel */
    .panel-detail {
      flex: 1; display: flex; flex-direction: column;
      background: var(--c-bg); min-width: 0;
    }

    .detail-scroll {
      flex: 1; overflow-y: auto;
      padding: 24px 24px 0;
      display: flex; flex-direction: column; gap: 0;
    }

    .detail-header {
      margin-bottom: 20px;
    }
    .btn-back-mobile {
      display: none; align-items: center; justify-content: center;
      width: 34px; height: 34px; border-radius: var(--radius-sm);
      background: transparent; border: 1px solid var(--c-border);
      color: var(--c-muted); cursor: pointer; margin-bottom: 12px;
      transition: all 0.2s;
    }
    .btn-back-mobile:hover { background: var(--c-primary-light); color: var(--c-primary); border-color: transparent; }
    .detail-title-row {
      display: flex; align-items: center; gap: 12px;
      margin-bottom: 12px;
    }
    .detail-avatar {
      width: 36px; height: 36px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      font-size: 14px; font-weight: 700; flex-shrink: 0;
      background: linear-gradient(135deg, var(--c-primary), #8b5cf6);
      color: #fff;
    }
    .detail-title {
      font-family: var(--font-display);
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--c-text);
      margin: 0;
    }
    .detail-meta {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
      margin-bottom: 6px;
    }
    .st-badge, .pri-badge, .assignee-badge, .sla-badge, .date-badge {
      font-size: 11px; font-weight: 600;
      padding: 4px 10px; border-radius: 100px;
    }
    .st-open { background: rgba(245,158,11,0.12); color: var(--c-warning, #f59e0b); }
    .st-progress { background: rgba(99,102,241,0.12); color: var(--c-primary); }
    .st-pending { background: rgba(245,158,11,0.12); color: var(--c-warning, #f59e0b); }
    .st-resolved { background: rgba(22,163,74,0.12); color: var(--c-success, #16a34a); }
    .st-closed { background: rgba(139,143,163,0.12); color: var(--c-muted); }
    .st-urgent { background: rgba(220,38,38,0.12); color: var(--c-error, #dc2626); }
    .pri-low { background: rgba(139,143,163,0.12); color: var(--c-muted); }
    .pri-medium { background: rgba(245,158,11,0.12); color: var(--c-warning, #f59e0b); }
    .pri-high { background: rgba(245,158,11,0.15); color: #d97706; }
    .pri-critical { background: rgba(220,38,38,0.12); color: var(--c-error, #dc2626); }
    .assignee-badge { background: var(--c-primary-light); color: var(--c-primary); }
    .sla-badge { background: rgba(22,163,74,0.12); color: var(--c-success, #16a34a); }
    .sla-badge.sla-overdue { background: rgba(220,38,38,0.12); color: var(--c-error, #dc2626); }
    .sla-badge.sla-urgent { background: rgba(245,158,11,0.12); color: var(--c-warning, #f59e0b); }
    .sla-dot {
      width: 6px; height: 6px; border-radius: 50%;
      display: inline-block; margin-right: 4px;
      vertical-align: middle; background: currentColor;
    }
    .date-badge { background: rgba(139,143,163,0.1); color: var(--c-muted); }
    .detail-creator { font-size: 12px; color: var(--c-muted); margin: 0; }

    .detail-actions {
      display: flex; align-items: center; gap: 8px;
      padding: 14px 0; margin-bottom: 8px;
      border-bottom: 1px solid var(--c-border);
    }
    .act-btn {
      padding: 8px 16px; border-radius: var(--radius-sm);
      font-family: var(--font-body); font-size: 13px; font-weight: 600;
      border: none; cursor: pointer; white-space: nowrap;
      transition: all 0.2s;
    }
    .act-btn--primary { background: var(--c-primary); color: #fff; }
    .act-btn--primary:hover { opacity: 0.9; }
    .act-select {
      padding: 7px 12px; border-radius: var(--radius-sm);
      border: 1px solid var(--c-border); background: var(--c-surface);
      font-family: var(--font-body); font-size: 12px; font-weight: 500;
      color: var(--c-text); outline: none; cursor: pointer;
    }
    .act-select:focus { border-color: var(--c-primary); }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 16px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--c-border);
      margin-bottom: 0;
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
      overflow-wrap: break-word;
    }

    .section {
      padding: 20px 0;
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

    .conv-list {
      display: flex; flex-direction: column; gap: 12px;
    }
    .conv-bubble {
      max-width: 85%;
      padding: 12px 16px;
      border-radius: 16px;
      font-size: 13px;
      line-height: 1.5;
    }
    .bubble-user {
      align-self: flex-end;
      background: var(--c-primary);
      color: white;
      border-bottom-right-radius: 4px;
    }
    .bubble-agent {
      align-self: flex-start;
      background: var(--c-primary-light);
      color: var(--c-text);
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
    .bubble-user .bubble-author { color: rgba(255,255,255,0.85); }
    .bubble-agent .bubble-author { color: var(--c-primary); }
    .bubble-time {
      font-size: 10px;
      opacity: 0.6;
    }
    .bubble-user .bubble-time { color: rgba(255,255,255,0.6); }
    .bubble-text { margin: 0; }
    .bubble-user .bubble-text { color: rgba(255,255,255,0.9); }
    .bubble-agent .bubble-text { color: var(--c-text); }
    .conv-empty {
      text-align: center;
      padding: 20px 0;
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
    .btn-send, .btn-request {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 18px;
      border: none;
      border-radius: var(--radius-sm);
      font-size: 13px;
      font-weight: 600;
      font-family: var(--font-body);
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-send:disabled, .btn-request:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-send { background: var(--c-primary); color: white; }
    .btn-send:hover:not(:disabled) { opacity: 0.9; }
    .btn-request { background: rgba(245,158,11,0.12); color: #b45309; }
    .btn-request:hover:not(:disabled) { background: rgba(245,158,11,0.2); }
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

    /* Detail empty state */
    .detail-empty {
      flex: 1; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 12px;
    }

    .de-icon {
      width: 64px; height: 64px; border-radius: 20px;
      display: flex; align-items: center; justify-content: center;
      background: var(--c-surface); color: var(--c-muted);
    }

    .de-text { font-size: 14px; color: var(--c-muted); margin: 0; }

    /* Responsive */
    @media (max-width: 1023px) {
      .panel-list { width: 100%; max-width: 100%; }
      .hidden-mobile { display: none !important; }
      .lg-hidden { display: flex !important; }
      .topbar-title { font-size: 17px; }
      .info-grid { grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); }
      .detail-scroll { padding: 16px 16px 0; }
      .detail-actions { flex-wrap: wrap; }
    }

    @media (max-width: 640px) {
      .topbar { padding: 10px 14px; }
      .topbar-title { font-size: 15px; }
      .topbar-left { gap: 8px; }
      .topbar-badge { font-size: 10px; padding: 2px 8px; }
      .filters { padding: 10px 12px 8px; }
      .filter-row { flex-direction: column; gap: 6px; }
      .filter-select { width: 100%; }
      .ticket-body { padding: 10px; }
      .detail-scroll { padding: 14px 14px 0; }
      .info-grid { grid-template-columns: 1fr 1fr; gap: 12px; }
      .detail-actions { flex-wrap: wrap; }
      .detail-title { font-size: 1.1rem; }
      .response-actions { flex-wrap: wrap; }
      .btn-send, .btn-request { padding: 8px 14px; font-size: 12px; }
    }

    @media (min-width: 1024px) {
      .lg-hidden { display: none !important; }
    }
  `]
})
export class AgentTicketsComponent implements OnInit {
  private service = inject(AgentTicketService);
  private auth = inject(AuthService);

  tickets = signal<AgentTicket[]>([]);
  selectedTicket = signal<AgentTicket | null>(null);
  responses = signal<TicketResponse[]>([]);
  searchTerm = signal('');
  statusFilter = signal('');
  assignFilter = signal('mine');
  newResponse = signal('');
  sending = signal(false);
  loading = signal(true);
  agents = signal<{ username: string; email: string; nombre: string }[]>([]);
  listVisible = signal(true);

  currentUser = computed(() => this.auth.user()?.username ?? '');

  nameMap = computed(() => {
    const map = new Map<string, string>();
    for (const a of this.agents()) {
      map.set(a.username, a.nombre);
    }
    return map;
  });

  assignedTickets = computed(() =>
    this.tickets().filter(t => t.assigned_to === this.currentUser())
  );

  filteredTickets = computed(() => {
    let list = this.tickets();
    const sf = this.statusFilter();
    const af = this.assignFilter();
    const st = this.searchTerm().toLowerCase();

    if (af === 'mine') list = list.filter(t => t.assigned_to === this.currentUser());
    else if (af === 'unassigned') list = list.filter(t => !t.assigned_to);

    if (sf) list = list.filter(t => t.status === sf);
    if (st) list = list.filter(t => t.title.toLowerCase().includes(st) || (t.description?.toLowerCase() || '').includes(st));

    return list;
  });

  ngOnInit(): void {
    this.loadTickets();
    this.service.listAgents().subscribe({
      next: data => this.agents.set(data)
    });
  }

  agentName(username: string | null | undefined): string {
    if (!username) return 'Sin asignar';
    return this.nameMap().get(username) || username.split('@')[0] || username;
  }

  loadTickets(): void {
    this.loading.set(true);
    this.service.listAll().subscribe({
      next: data => {
        this.tickets.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  takeTicket(t: AgentTicket): void {
    this.service.assignTicket(t.id, this.currentUser()).subscribe({
      next: () => {
        this.tickets.update(ts => ts.map(x => x.id === t.id ? { ...x, assigned_to: this.currentUser() } : x));
        this.selectedTicket.update(x => x?.id === t.id ? { ...x, assigned_to: this.currentUser() } : x);
      }
    });
  }

  reassignTicket(event: Event, t: AgentTicket): void {
    const target = event.target as HTMLSelectElement;
    const newAgent = target.value;
    if (!newAgent) return;
    this.service.assignTicket(t.id, newAgent).subscribe({
      next: () => {
        this.tickets.update(ts => ts.map(x => x.id === t.id ? { ...x, assigned_to: newAgent } : x));
        this.selectedTicket.update(x => x?.id === t.id ? { ...x, assigned_to: newAgent } : x);
      }
    });
  }

  requestInfo(): void {
    const content = this.newResponse().trim();
    const ticket = this.selectedTicket();
    if (!content || !ticket || this.sending()) return;

    this.sending.set(true);
    this.service.requestInfo(ticket.id, content).subscribe({
      next: () => {
        this.newResponse.set('');
        this.sending.set(false);
        this.selectTicket(ticket);
        this.loadTickets();
      },
      error: () => this.sending.set(false)
    });
  }

  selectTicket(t: AgentTicket): void {
    this.selectedTicket.set(t);
    this.listVisible.set(false);
    this.newResponse.set('');
    this.service.getResponses(t.id).subscribe({
      next: r => this.responses.set(r),
      error: () => this.responses.set([])
    });
  }

  sendResponse(): void {
    const content = this.newResponse().trim();
    const ticket = this.selectedTicket();
    if (!content || !ticket || this.sending()) return;

    this.sending.set(true);
    this.service.addResponse(ticket.id, content).subscribe({
      next: r => {
        this.responses.update(res => [...res, r]);
        this.newResponse.set('');
        this.sending.set(false);
        this.loadTickets();
      },
      error: () => this.sending.set(false)
    });
  }

  updateStatus(event: Event, ticketId: number): void {
    const select = event.target as HTMLSelectElement;
    const status = select.value;
    this.service.updateStatus(ticketId, status).subscribe({
      next: () => {
        this.tickets.update(tickets =>
          tickets.map(t => t.id === ticketId ? { ...t, status } : t)
        );
        this.selectedTicket.update(t => t?.id === ticketId ? { ...t, status } : t);
      }
    });
  }

  onSearch(): void {}
  onFilterChange(): void {}

  statusLabel(s: string): string {
    const map: Record<string, string> = { OPEN: 'Abierto', IN_PROGRESS: 'En progreso', PENDING_INFO: 'Esperando info', RESOLVED: 'Resuelto', CLOSED: 'Cerrado', URGENT: 'Urgente' };
    return map[s] || s;
  }

  statusBg(s: string): string {
    const map: Record<string, string> = { OPEN: 'rgba(170,131,246,0.15)', IN_PROGRESS: 'rgba(132,84,209,0.1)', PENDING_INFO: 'rgba(255,193,7,0.15)', RESOLVED: 'var(--brand-success-light)', CLOSED: 'rgba(139,135,153,0.15)', URGENT: 'rgba(237,100,111,0.15)' };
    return map[s] || 'rgba(139,135,153,0.15)';
  }

  statusColor(s: string): string {
    const map: Record<string, string> = { OPEN: '#6366f1', IN_PROGRESS: '#d97706', PENDING_INFO: '#9333ea', RESOLVED: '#059669', CLOSED: '#64748b', URGENT: '#dc2626' };
    return map[s] || '#64748b';
  }

  priorityLabel(p: string): string {
    const map: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', CRITICAL: 'Crítica' };
    return map[p] || p;
  }

  priorityColor(p: string): string {
    const map: Record<string, string> = { LOW: '#64748b', MEDIUM: '#b45309', HIGH: '#c2410c', CRITICAL: '#b91c1c' };
    return map[p] || '#64748b';
  }

  priorityColorBorder(p: string): string {
    const map: Record<string, string> = { LOW: '#a0aec0', MEDIUM: '#f59e0b', HIGH: '#f97316', CRITICAL: '#ef4444' };
    return map[p] || '#a0aec0';
  }

  isOverdue(iso: string): boolean {
    return !!iso && new Date(iso).getTime() < Date.now();
  }

  isUrgent(iso: string): boolean {
    if (!iso) return false;
    const diff = new Date(iso).getTime() - Date.now();
    return diff > 0 && diff < 14400000;
  }

  formatDate(iso: string): string {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  formatDeadline(iso: string): string {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  formatSlaDeadline(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    const diff = d.getTime() - Date.now();
    const dateStr = d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    if (diff < 0) return 'VENCIDO ' + dateStr;
    return dateStr;
  }

  deadlineColor(iso: string): string {
    if (!iso) return 'var(--neutral-400)';
    const diff = new Date(iso).getTime() - Date.now();
    if (diff < 0) return '#ef4444';
    const hours = diff / 3600000;
    if (hours < 4) return '#f59e0b';
    return '#10b981';
  }
}
