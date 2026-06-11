import { Component, input, inject } from '@angular/core';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { Router } from '@angular/router';

interface BreadcrumbItem {
  label: string;
  url?: string;
}

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [BreadcrumbModule],
  template: `
    <div class="page-header">
      @if (showBreadcrumb()) {
        <p-breadcrumb [model]="breadcrumbItems" />
      }
      <div class="header-row">
        <div>
          <h1 class="header-title">{{ title() }}</h1>
          @if (subtitle(); as sub) {
            <p class="header-subtitle">{{ sub }}</p>
          }
        </div>
        <div class="header-actions">
          <ng-content select="[actions]" />
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { padding: 1.5rem 2rem 0; }
    .header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; margin-top: 0.5rem; }
    .header-title { font-size: 1.5rem; font-weight: 700; color: #1a1a2e; margin: 0; }
    .header-subtitle { font-size: 0.875rem; color: #8B8799; margin: 0.25rem 0 0; }
    .header-actions { display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0; }
    :host ::ng-deep .p-breadcrumb { background: transparent; border: none; padding: 0; font-size: 0.8125rem; }
    :host ::ng-deep .p-breadcrumb .p-menuitem-text { color: #8B8799; }
    :host ::ng-deep .p-breadcrumb .p-menuitem-link:hover .p-menuitem-text { color: #1a1a2e; }
    :host ::ng-deep .p-breadcrumb .p-breadcrumb-chevron { color: #ccc; margin: 0 0.25rem; }
    :host ::ng-deep .p-breadcrumb .p-menuitem:last-child .p-menuitem-text { color: #1a1a2e; font-weight: 600; }
  `]
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly showBreadcrumb = input(false);

  private readonly router = inject(Router);

  get breadcrumbItems(): BreadcrumbItem[] {
    const urlParts = this.router.url.split('/').filter(Boolean);
    const labelOverrides: Record<string, string> = {
      scrum: 'Scrum',
      projects: 'Proyectos',
      board: 'Tablero',
      tasks: 'Tareas',
      new: 'Nuevo',
      dashboard: 'Dashboard',
      users: 'Usuarios',
    };
    const items: BreadcrumbItem[] = [{ label: 'Inicio', url: '/dashboard' }];
    let path = '';
    for (const part of urlParts) {
      path += '/' + part;
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(part);
      const label = isUuid ? this.title() : (labelOverrides[part.toLowerCase()] ?? part.charAt(0).toUpperCase() + part.slice(1));
      items.push({ label, url: path });
    }
    return items;
  }
}
