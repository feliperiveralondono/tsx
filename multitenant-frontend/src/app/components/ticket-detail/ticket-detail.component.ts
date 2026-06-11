import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TicketService } from '../../services/ticket.service';
import { TicketDetail } from '../../models/ticket.model';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen p-6" style="background:var(--surface-page);">
      <div class="max-w-4xl mx-auto">

        <a routerLink="/admin/analytics" class="inline-flex items-center gap-1 text-sm mb-4 hover:opacity-80"
           style="color:var(--brand-primary);">
          &larr; Volver al Dashboard
        </a>

        @if (loading()) {
        <div class="text-center py-20">
          <div class="animate-spin rounded-full h-8 w-8 mx-auto" style="border:2px solid var(--neutral-200);border-top-color:var(--brand-primary);"></div>
          <p class="mt-3 text-sm" style="color:#666;">Cargando ticket...</p>
        </div>
        } @else if (ticket(); as t) {
        <div class="bg-white shadow-sm overflow-hidden" style="border-radius:var(--radius-xl);">

          <!-- Header -->
          <div class="p-6" style="background:linear-gradient(135deg, transparent 0%, var(--surface-card) 100%);">
            <div class="flex items-start justify-between">
              <div>
                <div class="flex items-center gap-3 mb-1">
                  <h1 class="text-xl font-bold text-white">#{{ t.id }} — {{ t.title }}</h1>
                  @if (t.externallyValidated) {
                  <span class="inline-flex items-center justify-center w-7 h-7 rounded-full"
                        style="background:var(--brand-success-light);"
                        title="Validación externa exitosa">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--brand-success)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </span>
                  }
                </div>
                <p class="text-sm" style="color:var(--neutral-500);">{{ t.type }}</p>
              </div>
              <span class="text-xs font-semibold px-3 py-1.5 rounded-full"
                    [style.background]="statusBg(t.status)"
                    [style.color]="statusColor(t.status)">
                {{ t.status }}
              </span>
            </div>
          </div>

          <!-- Body -->
          <div class="p-6 space-y-6">

            <!-- Info grid -->
            <div class="grid grid-cols-2 gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Prioridad</p>
                <p class="mt-1 text-sm font-medium" style="color:var(--neutral-700);">
                  <span class="text-xs font-semibold px-2 py-1 rounded" style="border-radius:6px;"
                        [style.background]="priorityBg(t.priority)" [style.color]="priorityColor(t.priority)">
                    {{ t.priority }}
                  </span>
                </p>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Tipo</p>
                <p class="mt-1 text-sm font-medium" style="color:var(--neutral-700);">{{ t.type || 'GENERAL' }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Asignado a</p>
                <p class="mt-1 text-sm font-medium" style="color:var(--neutral-700);">{{ t.assignedTo || '—' }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Usuario ID</p>
                <p class="mt-1 text-sm font-medium" style="color:var(--neutral-700);">{{ t.userId || '—' }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Creado</p>
                <p class="mt-1 text-sm font-medium" style="color:var(--neutral-700);">{{ t.createdAt }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Actualizado</p>
                <p class="mt-1 text-sm font-medium" style="color:var(--neutral-700);">{{ t.updatedAt }}</p>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Vence SLA</p>
                <p class="mt-1 text-sm font-medium" [style.color]="slaDeadlineColor(t.slaDeadline)">{{ t.slaDeadline ? formatSlaDeadline(t.slaDeadline) : '—' }}</p>
              </div>
              @if (t.slaPriority) {
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider" style="color:var(--neutral-500);">Prioridad SLA</p>
                <p class="mt-1 text-sm font-medium" style="color:var(--neutral-700);">{{ t.slaPriority }}</p>
              </div>
              }
            </div>

            <!-- Description -->
            @if (t.description) {
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider mb-2" style="color:var(--neutral-500);">Descripción</p>
              <p class="text-sm leading-relaxed" style="color:#555;">{{ t.description }}</p>
            </div>
            }

            <!-- Tags -->
            @if (t.tags.length > 0) {
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider mb-2" style="color:var(--neutral-500);">Etiquetas</p>
              <div class="flex flex-wrap gap-2">
                @for (tag of t.tags; track tag) {
                <span class="text-xs font-medium px-2.5 py-1 rounded-full"
                      [style.background]="tag === 'PRE_APPROVED' ? 'var(--brand-success-light)' : 'var(--neutral-100)'"
                      [style.color]="tag === 'PRE_APPROVED' ? 'var(--brand-success)' : '#555'"
                      [style.border]="tag === 'PRE_APPROVED' ? '1px solid var(--brand-success)' : '1px solid transparent'">
                  @if (tag === 'PRE_APPROVED') {
                  <span class="inline-flex items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--brand-success)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    {{ tag }}
                  </span>
                  } @else {
                  {{ tag }}
                  }
                </span>
                }
              </div>
            </div>
            }

            <!-- External Validation Status -->
            <div class="p-4 rounded-lg" style="background:var(--brand-primary-light);">
              <div class="flex items-center gap-3">
                @if (t.externallyValidated) {
                <span class="inline-flex items-center justify-center w-10 h-10 rounded-full"
                      style="background:var(--brand-success-light);">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--brand-success)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                </span>
                <div>
                  <p class="text-sm font-semibold" style="color:var(--brand-success);">Validación Externa Exitosa</p>
                  <p class="text-xs mt-0.5" style="color:#666;">El ticket fue pre-aprobado por el sistema de nómina (Thurni).</p>
                </div>
                } @else if (t.tags.includes('PENDIENTE_VALIDACION_MANUAL')) {
                <span class="inline-flex items-center justify-center w-10 h-10 rounded-full"
                      style="background:rgba(237,100,111,0.15);">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--brand-error)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                </span>
                <div>
                  <p class="text-sm font-semibold" style="color:var(--brand-error);">Pendiente de Validación Manual</p>
                  <p class="text-xs mt-0.5" style="color:#666;">La validación automática falló. Se requiere revisión manual.</p>
                </div>
                } @else {
                <span class="inline-flex items-center justify-center w-10 h-10 rounded-full"
                      style="background:rgba(132,84,209,0.1);">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--brand-primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                </span>
                <div>
                  <p class="text-sm font-semibold" style="color:var(--brand-primary);">Sin Validación Externa</p>
                  <p class="text-xs mt-0.5" style="color:#666;">Este ticket no requiere validación externa o no ha sido procesado.</p>
                </div>
                }
              </div>
            </div>

          </div>
        </div>
        } @else {
        <div class="text-center py-20">
          <p class="text-sm" style="color:#999;">Ticket no encontrado.</p>
        </div>
        }
      </div>
    </div>
  `
})
export class TicketDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private ticketService = inject(TicketService);

  ticket = signal<TicketDetail | null>(null);
  loading = signal(true);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.ticketService.getTicketDetail(id).subscribe({
        next: t => {
          this.ticket.set(t);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
    } else {
      this.loading.set(false);
    }
  }

  statusBg(s: string): string {
    const m: Record<string, string> = { OPEN: 'var(--brand-warning)', CLOSED: 'var(--brand-success-light)', URGENT: 'var(--brand-error-light)', 'Pendiente de Validación Manual': 'var(--brand-warning)' };
    return m[s] || 'var(--surface-page)';
  }
  statusColor(s: string): string {
    const m: Record<string, string> = { OPEN: 'var(--brand-warning)', CLOSED: '#2E7D32', URGENT: '#C62828', 'Pendiente de Validación Manual': 'var(--brand-warning)' };
    return m[s] || '#616161';
  }
  priorityBg(p: string): string {
    const m: Record<string, string> = { CRITICAL: 'var(--brand-error-light)', HIGH: 'var(--brand-warning)', MEDIUM: 'var(--brand-success-light)', LOW: 'var(--surface-page)' };
    return m[p] || 'var(--surface-page)';
  }
  priorityColor(p: string): string {
    const m: Record<string, string> = { CRITICAL: '#C62828', HIGH: 'var(--brand-warning)', MEDIUM: '#2E7D32', LOW: '#616161' };
    return m[p] || '#616161';
  }

  formatSlaDeadline(iso: string): string {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  slaDeadlineColor(iso: string | null | undefined): string {
    if (!iso) return 'var(--neutral-700)';
    const diff = new Date(iso).getTime() - Date.now();
    if (diff < 0) return 'var(--brand-error)';
    const hours = diff / 3600000;
    if (hours < 4) return 'var(--brand-warning)';
    return 'var(--brand-success)';
  }
}
