import { Component, OnInit, OnDestroy, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EscalationService } from '../../services/escalation.service';
import { EscalationRule } from '../../models/escalation.model';

@Component({
  selector: 'app-escalation-rules',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen p-6" style="background:var(--neutral-50);">
      <div class="max-w-6xl mx-auto">

        <h1 class="text-2xl font-bold mb-6" style="color:var(--neutral-700);">Reglas de Escalación</h1>

        <!-- Rules table -->
        <div class="bg-white shadow-sm overflow-hidden mb-6" style="border-radius:var(--radius-lg);">
          <div style="background:var(--brand-primary-light);padding:14px 20px;">
            <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">Reglas por Prioridad</h3>
          </div>
          <div class="overflow-x-auto p-5">
            <table class="w-full text-sm">
              <thead>
                <tr style="background:var(--brand-primary-light);">
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Prioridad</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Umbral (%)</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Acción</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Rol Objetivo</th>
                </tr>
              </thead>
              <tbody class="divide-y" style="border-color:var(--neutral-100);">
                @for (rule of service.rules(); track $index) {
                <tr>
                  <td class="px-4 py-3">
                    <span class="text-xs font-semibold px-2 py-1 rounded"
                          [style.background]="priorityBg(rule.priority)" [style.color]="priorityColor(rule.priority)">
                      {{ rule.priority }}
                    </span>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <div class="flex-1" style="background:var(--neutral-100);border-radius:var(--radius-lg);height:8px;max-width:120px;">
                        <div [style.width.%]="rule.thresholdPercent" style="background:var(--brand-primary);border-radius:var(--radius-lg);height:8px;transition:width 0.3s;"></div>
                      </div>
                      <span class="text-xs font-semibold" style="color:var(--neutral-700);">{{ rule.thresholdPercent }}%</span>
                    </div>
                  </td>
                  <td class="px-4 py-3">
                    <span class="text-xs px-2 py-1 rounded font-medium"
                          [style.background]="actionBg(rule.action)" [style.color]="actionColor(rule.action)">
                      {{ actionLabel(rule.action) }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-sm" style="color:var(--neutral-600);">{{ rule.targetRole }}</td>
                </tr>
                } @empty {
                <tr>
                  <td colspan="4" class="px-4 py-10 text-center text-sm" style="color:var(--neutral-400);">Sin reglas configuradas</td>
                </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Real-time events -->
        <div class="bg-white shadow-sm overflow-hidden mb-6" style="border-radius:var(--radius-lg);">
          <div style="background:var(--brand-primary-light);padding:14px 20px;" class="flex justify-between items-center">
            <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">Eventos en Tiempo Real</h3>
            <span class="text-xs font-semibold px-2 py-1 rounded"
                  [style.background]="wsConnected ? 'var(--brand-success-light)' : 'var(--brand-error-light)'"
                  [style.color]="wsConnected ? 'var(--brand-success)' : 'var(--brand-error)'">
              {{ wsConnected ? 'Conectado' : 'Desconectado' }}
            </span>
          </div>
          <div class="p-5">
            @if (service.events().length === 0) {
              <p class="text-sm text-center py-6" style="color:var(--neutral-400);">Esperando eventos de escalación...</p>
            }
            <div class="space-y-2 max-h-64 overflow-y-auto">
              @for (evt of service.events(); track $index) {
              <div class="flex items-center gap-3 p-3 rounded-lg text-sm" style="background:var(--neutral-50);border:1px solid var(--neutral-100);">
                <span class="text-xs font-bold px-2 py-0.5 rounded" style="background:var(--brand-primary-light);color:var(--brand-primary);">
                  #{{ evt.ticketId }}
                </span>
                <span class="text-xs font-medium px-2 py-0.5 rounded" style="background:var(--brand-warning);color:var(--brand-warning);">
                  {{ evt.action }}
                </span>
                <span style="color:var(--neutral-600);">→ {{ evt.target }}</span>
              </div>
              }
            </div>
          </div>
        </div>

        <!-- Audit log -->
        <div class="bg-white shadow-sm overflow-hidden" style="border-radius:var(--radius-lg);">
          <div style="background:var(--brand-primary-light);padding:14px 20px;">
            <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">Historial de Auditoría</h3>
          </div>
          <div class="overflow-x-auto p-5">
            <table class="w-full text-sm">
              <thead>
                <tr style="background:var(--brand-primary-light);">
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Ticket</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Prioridad</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Umbral</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Acción</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Asignado a</th>
                  <th class="text-left px-4 py-3 text-xs font-semibold uppercase" style="color:var(--brand-primary);">Fecha</th>
                </tr>
              </thead>
              <tbody class="divide-y" style="border-color:var(--neutral-100);">
                @for (entry of service.audit(); track entry.id) {
                <tr>
                  <td class="px-4 py-3 font-medium" style="color:var(--neutral-700);">#{{ entry.ticketId }}</td>
                  <td class="px-4 py-3">
                    <span class="text-xs font-semibold px-2 py-0.5 rounded"
                          [style.background]="priorityBg(entry.priority)" [style.color]="priorityColor(entry.priority)">
                      {{ entry.priority }}
                    </span>
                  </td>
                  <td class="px-4 py-3">{{ entry.thresholdPercent }}%</td>
                  <td class="px-4 py-3">
                    <span class="text-xs px-2 py-0.5 rounded font-medium"
                          [style.background]="actionBg(entry.action)" [style.color]="actionColor(entry.action)">
                      {{ actionLabel(entry.action) }}
                    </span>
                  </td>
                  <td class="px-4 py-3" style="color:var(--neutral-600);">{{ entry.assignedTo }}</td>
                  <td class="px-4 py-3 text-xs" style="color:var(--neutral-500);">{{ entry.timestamp | date:'dd/MM/yyyy HH:mm' }}</td>
                </tr>
                } @empty {
                <tr>
                  <td colspan="6" class="px-4 py-10 text-center text-sm" style="color:var(--neutral-400);">Sin eventos de auditoría</td>
                </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  `
})
export class EscalationRulesComponent implements OnInit, OnDestroy {
  service = inject(EscalationService);
  wsConnected = false;

  private wsWatcher = effect(() => {
    this.wsConnected = this.service.events().length > 0
      && (this.service as any)['ws']?.readyState === WebSocket.OPEN;
  });

  ngOnInit(): void {
    this.service.fetchRules().subscribe();
    this.service.fetchAuditLogs().subscribe();
    this.service.connectWebSocket();
  }

  ngOnDestroy(): void {
    this.service.disconnectWebSocket();
  }

  actionLabel(action: string): string {
    const m: Record<string, string> = {
      REASSIGN_SUPERVISOR: 'Reasignar Supervisor',
      NOTIFY_LEADER: 'Notificar Líder',
      NOTIFY_AGENT: 'Notificar Agente'
    };
    return m[action] || action;
  }

  priorityBg(p: string): string {
    const m: Record<string, string> = { CRITICAL: 'var(--brand-error-light)', HIGH: 'var(--brand-warning)', MEDIUM: 'var(--brand-success-light)', LOW: 'var(--neutral-50)' };
    return m[p] || 'var(--neutral-50)';
  }

  priorityColor(p: string): string {
    const m: Record<string, string> = { CRITICAL: 'var(--brand-error)', HIGH: 'var(--brand-warning)', MEDIUM: 'var(--brand-success)', LOW: 'var(--neutral-600)' };
    return m[p] || 'var(--neutral-600)';
  }

  actionBg(action: string): string {
    const m: Record<string, string> = {
      REASSIGN_SUPERVISOR: 'var(--brand-error-light)',
      NOTIFY_LEADER: 'var(--brand-success-light)',
      NOTIFY_AGENT: '#E3F2FD'
    };
    return m[action] || 'var(--neutral-100)';
  }

  actionColor(action: string): string {
    const m: Record<string, string> = {
      REASSIGN_SUPERVISOR: 'var(--brand-error)',
      NOTIFY_LEADER: 'var(--brand-success)',
      NOTIFY_AGENT: '#1565C0'
    };
    return m[action] || 'var(--neutral-600)';
  }
}
