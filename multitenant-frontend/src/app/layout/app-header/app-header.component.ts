import { Component, inject, input, output, signal, effect } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { NgClass } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { BadgeModule } from 'primeng/badge';
import { PopoverModule } from 'primeng/popover';
import { filter } from 'rxjs/operators';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import type { MenuItem } from 'primeng/api';

@Component({
  selector: 'app-app-header',
  standalone: true,
  imports: [NgClass, ButtonModule, BadgeModule, PopoverModule, BreadcrumbModule],
  template: `
    <header class="app-header">
      <button pButton icon="pi pi-bars" size="small" text (click)="toggleSidebar.emit()"></button>

      <p-breadcrumb [model]="breadcrumbItems()" class="header-breadcrumb" />

      <span class="tenant-name">TSX Technologies</span>

      <button
        pButton
        icon="pi pi-bell"
        size="small"
        text
        class="notification-btn"
        (click)="notifPanel.toggle($event)"
      >
        @if (notificationCount() > 0) {
          <p-badge [value]="notificationCount()" severity="danger" class="notif-badge" />
        }
      </button>

      <p-popover #notifPanel>
        <div class="notifications-list">
          @for (n of notifications(); track n.id) {
            <div class="notif-item">
              <i [class]="n.icon"></i>
              <div class="notif-content">
                <span class="notif-text">{{ n.text }}</span>
                <span class="notif-time">{{ n.time }}</span>
              </div>
            </div>
          }
        </div>
      </p-popover>
    </header>
  `,
  styles: [`
    .app-header { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 1.25rem; background: #fff; border-bottom: 1px solid #e5e7eb; height: 56px; }
    .header-breadcrumb { flex: 1; }
    .tenant-name { font-size: 0.8125rem; color: #6b7280; font-weight: 500; }
    .notification-btn { position: relative; }
    .notif-badge { position: absolute; top: -4px; right: -4px; font-size: 0.625rem; }
    .notifications-list { display: flex; flex-direction: column; gap: 0.5rem; min-width: 280px; padding: 0.5rem; }
    .notif-item { display: flex; align-items: flex-start; gap: 0.5rem; padding: 0.5rem; border-radius: 6px; transition: background 0.15s; cursor: pointer; }
    .notif-item:hover { background: #f3f4f6; }
    .notif-content { display: flex; flex-direction: column; gap: 0.125rem; }
    .notif-text { font-size: 0.8125rem; color: #1f2937; }
    .notif-time { font-size: 0.6875rem; color: #9ca3af; }
  `]
})
export class AppHeaderComponent {
  private readonly router = inject(Router);

  readonly isSidebarCollapsed = input(false);
  readonly toggleSidebar = output<void>();

  readonly breadcrumbItems = signal<MenuItem[]>([]);
  readonly notificationCount = signal(5);
  readonly notifications = signal([
    { id: 1, icon: 'pi pi-check-circle', text: 'Sprint 1 completado', time: 'hace 2m' },
    { id: 2, icon: 'pi pi-user-plus', text: 'Pedro se unió al proyecto', time: 'hace 15m' },
    { id: 3, icon: 'pi pi-exclamation-triangle', text: 'Tarea BUG-004 vencida', time: 'hace 1h' },
    { id: 4, icon: 'pi pi-comment', text: 'Nuevo comentario en Login JWT', time: 'hace 2h' },
    { id: 5, icon: 'pi pi-file', text: 'Adjunto subido a Dashboard', time: 'hace 3h' },
  ]);

  constructor() {
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
    ).subscribe(() => {
      this.buildBreadcrumb();
    });
  }

  private buildBreadcrumb(): void {
    const root: MenuItem = { label: 'Inicio', routerLink: '/dashboard' };
    const items: MenuItem[] = [root];
    const url = this.router.url;
    const segments = url.split('/').filter(Boolean);
    let currentPath = '';
    for (const seg of segments) {
      currentPath += `/${seg}`;
      const label = this.humanize(seg);
      items.push({ label, routerLink: currentPath });
    }
    this.breadcrumbItems.set(items);
  }

  private humanize(seg: string): string {
    const map: Record<string, string> = {
      dashboard: 'Dashboard', projects: 'Proyectos', new: 'Nuevo', board: 'Tablero',
      tasks: 'Tareas', 'my-tasks': 'Mis Tareas', admin: 'Admin', users: 'Usuarios',
      'email-settings': 'Ajustes de Email',
    };
    return map[seg] ?? seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' ');
  }
}
