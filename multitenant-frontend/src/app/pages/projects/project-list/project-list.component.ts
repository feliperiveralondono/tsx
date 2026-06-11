import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { SlicePipe, CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import { permissions } from '../../../core/utils/permissions';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ProjectCardComponent } from '../../../shared/components/project-card/project-card.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import type { Project, ProjectStatus } from '../../../core/types/domain.types';

const STATUS_OPTIONS: { label: string; value: ProjectStatus | '' }[] = [
  { label: 'Todos', value: '' },
  { label: 'Activo', value: 'ACTIVE' },
  { label: 'Planificado', value: 'PLANNING' },
  { label: 'En espera', value: 'ON_HOLD' },
  { label: 'Completado', value: 'COMPLETED' },
  { label: 'Archivado', value: 'ARCHIVED' },
];

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Activo', PLANNING: 'Planificado', ON_HOLD: 'En espera',
  COMPLETED: 'Completado', ARCHIVED: 'Archivado',
};

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [
    CommonModule, SlicePipe, RouterModule, FormsModule,
    PageHeaderComponent, ProjectCardComponent, EmptyStateComponent,
  ],
  template: `
    <app-page-header title="Proyectos" subtitle="Gestiona todos los proyectos de la empresa" />

    <div class="p-6" style="font-family:var(--font-body);">
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 mb-6">
        <input [(ngModel)]="searchTerm"
          class="px-3 py-2 rounded-lg text-sm focus:outline-none w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs"
          style="background:var(--c-surface);border:1px solid var(--c-border);color:var(--c-text);font-family:var(--font-body);"
          placeholder="Buscar proyectos..." />

        <select [(ngModel)]="statusFilter"
          class="px-3 py-2 rounded-lg text-sm focus:outline-none w-full sm:w-auto"
          style="background:var(--c-surface);border:1px solid var(--c-border);color:var(--c-text);font-family:var(--font-body);">
          @for (opt of STATUS_OPTIONS; track opt.value) {
            <option [value]="opt.value">{{ opt.label }}</option>
          }
        </select>

        <div class="flex items-center gap-2 sm:gap-1.5 flex-shrink-0">
          <button (click)="redirectNew()"
            class="flex-1 sm:flex-none px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all hover:opacity-90"
            style="background:var(--c-primary);color:white;border:none;cursor:pointer;font-family:var(--font-body);">
            <span class="flex items-center justify-center gap-1.5">
              <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
              </svg>
              <span class="hidden sm:inline">Nuevo Proyecto</span>
              <span class="sm:hidden">Nuevo</span>
            </span>
          </button>

          <button (click)="viewMode.set('table')"
            class="flex-1 sm:flex-none px-2.5 sm:px-3 py-2 text-sm font-semibold rounded-lg transition-all hover:opacity-80"
            [style.background]="viewMode() === 'table' ? 'var(--c-primary)' : 'transparent'"
            [style.color]="viewMode() === 'table' ? 'white' : 'var(--c-muted)'"
            [style.border]="viewMode() === 'table' ? 'none' : '1px solid var(--c-border)'"
            style="cursor:pointer;font-family:var(--font-body);">
            <span class="flex items-center justify-center gap-1.5">
              <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
              </svg>
              <span class="hidden sm:inline">Tabla</span>
            </span>
          </button>

          <button (click)="viewMode.set('cards')"
            class="flex-1 sm:flex-none px-2.5 sm:px-3 py-2 text-sm font-semibold rounded-lg transition-all hover:opacity-80"
            [style.background]="viewMode() === 'cards' ? 'var(--c-primary)' : 'transparent'"
            [style.color]="viewMode() === 'cards' ? 'white' : 'var(--c-muted)'"
            [style.border]="viewMode() === 'cards' ? 'none' : '1px solid var(--c-border)'"
            style="cursor:pointer;font-family:var(--font-body);">
            <span class="flex items-center justify-center gap-1.5">
              <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/>
              </svg>
              <span class="hidden sm:inline">Tarjetas</span>
            </span>
          </button>
        </div>
      </div>

      @if (loading()) {
        <div class="rounded-xl p-6 border flex items-center gap-2" style="background:var(--c-surface);border-color:var(--c-border);box-shadow:var(--shadow-sm);">
          <span class="text-sm" style="color:var(--c-muted);font-family:var(--font-body);">Cargando proyectos…</span>
        </div>
      } @else if (viewMode() === 'cards') {
        @if (filteredProjects().length === 0) {
          <app-empty-state
            icon="pi pi-folder-open"
            title="No hay proyectos"
            description="Aún no se han creado proyectos. Crea el primero para empezar."
            actionLabel="Nuevo Proyecto"
            (onAction)="redirectNew()"
          />
        } @else {
          <div class="grid gap-4" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr));">
            @for (proj of filteredProjects(); track proj.id) {
              <app-project-card
                [project]="proj"
                (onArchive)="archiveProject($event)"
                (onDelete)="deleteProject($event)"
                (onViewBoard)="viewBoard($event)"
              />
            }
          </div>
        }
      }

      @if (loading()) {
      } @else if (viewMode() === 'table') {
        <div class="overflow-x-auto rounded-xl border" style="background:var(--c-surface);border-color:var(--c-border);box-shadow:var(--shadow-sm);">
          <table class="w-full text-sm min-w-[700px]">
            <thead>
              <tr style="background:var(--c-bg);">
                <th class="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider" style="color:var(--c-muted);font-family:var(--font-body);">Nombre</th>
                <th class="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider" style="color:var(--c-muted);font-family:var(--font-body);">Estado</th>
                <th class="hidden md:table-cell px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider" style="color:var(--c-muted);font-family:var(--font-body);">Inicio</th>
                <th class="hidden md:table-cell px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider" style="color:var(--c-muted);font-family:var(--font-body);">Fin</th>
                <th class="hidden lg:table-cell px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider" style="color:var(--c-muted);font-family:var(--font-body);">Visibilidad</th>
                <th class="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider" style="color:var(--c-muted);font-family:var(--font-body);">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (proj of filteredProjects(); track proj.id) {
                <tr class="border-t transition-all hover:opacity-90" style="border-color:var(--c-border);">
                  <td class="px-4 py-3.5 font-medium" style="color:var(--c-text);font-family:var(--font-body);">{{ proj.name }}</td>
                  <td class="px-4 py-3.5">
                    <span class="text-xs font-semibold px-2 py-0.5 rounded-full inline-flex items-center"
                      [style.background]="statusBg(proj.status)" [style.color]="statusColor(proj.status)">
                      {{ STATUS_LABEL[proj.status] ?? proj.status }}
                    </span>
                  </td>
                  <td class="hidden md:table-cell px-4 py-3.5" style="color:var(--c-muted);font-family:var(--font-body);">{{ proj.startDate ? (proj.startDate | slice:0:10) : '—' }}</td>
                  <td class="hidden md:table-cell px-4 py-3.5" style="color:var(--c-muted);font-family:var(--font-body);">{{ proj.dueDate ? (proj.dueDate | slice:0:10) : '—' }}</td>
                  <td class="hidden lg:table-cell px-4 py-3.5">
                    <span class="text-xs font-semibold px-2 py-0.5 rounded-full" style="background:var(--c-primary-light);color:var(--c-primary);font-family:var(--font-body);">
                      {{ proj.visibility }}
                    </span>
                  </td>
                  <td class="px-4 py-3.5">
                    <div class="flex items-center gap-2">
                      <button (click)="viewBoard(proj.id)"
                        class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all hover:opacity-90"
                        style="background:var(--c-primary);color:white;border:none;cursor:pointer;font-family:var(--font-body);">
                        Abrir
                      </button>
                      <button (click)="deleteProject(proj.id)"
                        class="p-1.5 rounded-lg transition-all hover:opacity-80"
                        style="background:transparent;border:1px solid var(--c-border);cursor:pointer;">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color:var(--c-muted);">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class ProjectListComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  readonly searchTerm = signal('');
  readonly statusFilter = signal<ProjectStatus | ''>('');
  readonly viewMode = signal<'cards' | 'table'>('cards');
  readonly STATUS_OPTIONS = STATUS_OPTIONS;
  readonly STATUS_LABEL = STATUS_LABEL;
  readonly projects = signal<Project[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.api.getProjects().subscribe({
      next: (list) => {
        this.projects.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  readonly filteredProjects = computed(() => {
    const tenantId = this.auth.currentUser()?.tenantId;
    let list = this.projects();
    if (tenantId) {
      list = list.filter(p => p.tenantId === tenantId);
    }
    const search = this.searchTerm().toLowerCase();
    if (search) {
      list = list.filter(p => p.name.toLowerCase().includes(search));
    }
    if (this.statusFilter()) {
      list = list.filter(p => p.status === this.statusFilter());
    }
    return list;
  });

  statusBg(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'var(--brand-success-light)', PLANNING: 'rgba(59,130,246,0.1)',
      ON_HOLD: 'rgba(245,158,11,0.15)', COMPLETED: 'rgba(139,135,153,0.15)',
      ARCHIVED: 'rgba(139,135,153,0.15)',
    };
    return map[status] ?? 'rgba(139,135,153,0.15)';
  }

  statusColor(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'var(--brand-success)', PLANNING: '#3B82F6',
      ON_HOLD: '#F59E0B', COMPLETED: 'var(--neutral-500)',
      ARCHIVED: 'var(--neutral-500)',
    };
    return map[status] ?? 'var(--neutral-500)';
  }

  deleteProject(projectId: string): void {
    const proj = this.projects().find(p => p.id === projectId);
    if (!proj) return;
    const confirmed = window.confirm(`¿Eliminar "${proj.name}"? Esta acción no se puede deshacer.`);
    if (!confirmed) return;
    this.api.deleteProject(projectId).subscribe({
      next: () => {
        this.projects.update(list => list.filter(p => p.id !== projectId));
      },
      error: (err) => {
        console.error('Failed to delete project:', err);
      },
    });
  }

  archiveProject(projectId: string): void {
    this.api.archiveProject(projectId).subscribe({
      next: (p) => {
        this.projects.update(list => list.map(proj => proj.id === p.id ? p : proj));
      },
    });
  }

  viewBoard(projectId: string): void {
    this.router.navigate(['/admin/scrum/projects', projectId]);
  }

  redirectNew(): void {
    this.router.navigate(['/admin/scrum/projects/new']);
  }
}
