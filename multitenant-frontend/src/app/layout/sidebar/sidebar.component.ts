import { Component, inject, input, computed, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '../../core/services/auth.service';
import { TenantService } from '../../services/tenant.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterModule, ButtonModule, AvatarModule, TagModule, TooltipModule],
  template: `
    <div class="sidebar" [class.collapsed]="collapsed()">
      <div class="sidebar-brand">
        @if (!collapsed()) {
          <span class="brand-text">TSX Proyectos</span>
        } @else {
          <i class="pi pi-briefcase brand-icon"></i>
        }
      </div>

      <nav class="sidebar-nav">
        <span class="nav-section">Proyectos</span>

        @switch (globalRole()) {
          @case ('SUPER_ADMIN') {
            <a routerLink="/dashboard" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Dashboard' : ''" tooltipPosition="right">
              <i class="pi pi-home"></i>
              @if (!collapsed()) { <span>Dashboard</span> }
            </a>
            <a routerLink="/super-admin" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'SuperAdmin' : ''" tooltipPosition="right">
              <i class="pi pi-building"></i>
              @if (!collapsed()) { <span>SuperAdmin</span> }
            </a>
            <a routerLink="/admin/consumption" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Consumo & Cuotas' : ''" tooltipPosition="right">
              <i class="pi pi-chart-bar"></i>
              @if (!collapsed()) { <span>Consumo & Cuotas</span> }
            </a>
            @if (showProjects()) {
              <a routerLink="/projects" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Mis Proyectos' : ''" tooltipPosition="right">
                <i class="pi pi-list"></i>
                @if (!collapsed()) { <span>Mis Proyectos</span> }
              </a>
              <a routerLink="/projects/new" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Nuevo Proyecto' : ''" tooltipPosition="right">
                <i class="pi pi-plus"></i>
                @if (!collapsed()) { <span>Nuevo Proyecto</span> }
              </a>
            }
          }
          @case ('ADMIN_EMPRESA') {
            <a routerLink="/dashboard" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Dashboard' : ''" tooltipPosition="right">
              <i class="pi pi-home"></i>
              @if (!collapsed()) { <span>Dashboard</span> }
            </a>
            <a routerLink="/admin-empresa" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Panel Admin' : ''" tooltipPosition="right">
              <i class="pi pi-shield"></i>
              @if (!collapsed()) { <span>Panel Admin</span> }
            </a>
            <a routerLink="/admin/consumption" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Consumo & Cuotas' : ''" tooltipPosition="right">
              <i class="pi pi-chart-bar"></i>
              @if (!collapsed()) { <span>Consumo & Cuotas</span> }
            </a>
            @if (showProjects()) {
              <a routerLink="/projects" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Mis Proyectos' : ''" tooltipPosition="right">
                <i class="pi pi-list"></i>
                @if (!collapsed()) { <span>Mis Proyectos</span> }
              </a>
              <a routerLink="/projects/new" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Nuevo Proyecto' : ''" tooltipPosition="right">
                <i class="pi pi-plus"></i>
                @if (!collapsed()) { <span>Nuevo Proyecto</span> }
              </a>
            }
          }
          @case ('PM') {
            <a routerLink="/dashboard" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Dashboard' : ''" tooltipPosition="right">
              <i class="pi pi-home"></i>
              @if (!collapsed()) { <span>Dashboard</span> }
            </a>
            @if (showProjects()) {
              <a routerLink="/projects" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Mis Proyectos' : ''" tooltipPosition="right">
                <i class="pi pi-list"></i>
                @if (!collapsed()) { <span>Mis Proyectos</span> }
              </a>
              <a routerLink="/projects/new" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Nuevo Proyecto' : ''" tooltipPosition="right">
                <i class="pi pi-plus"></i>
                @if (!collapsed()) { <span>Nuevo Proyecto</span> }
              </a>
            }
          }
          @case ('AGENTE') {
            <a routerLink="/dashboard" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Dashboard' : ''" tooltipPosition="right">
              <i class="pi pi-home"></i>
              @if (!collapsed()) { <span>Dashboard</span> }
            </a>
            @if (showProjects()) {
              <a routerLink="/projects" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Mis Proyectos' : ''" tooltipPosition="right">
                <i class="pi pi-list"></i>
                @if (!collapsed()) { <span>Mis Proyectos</span> }
              </a>
            }
          }
          @case ('USUARIO_FINAL') {
            <a routerLink="/mis-tickets" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Mis Solicitudes' : ''" tooltipPosition="right">
              <i class="pi pi-inbox"></i>
              @if (!collapsed()) { <span>Mis Solicitudes</span> }
            </a>
          }
        }

        @if (globalRole() !== 'USUARIO_FINAL') {
          <a routerLink="/tasks" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Tareas' : ''" tooltipPosition="right">
            <i class="pi pi-check-square"></i>
            @if (!collapsed()) { <span>Tareas</span> }
          </a>
          <a routerLink="/tasks/new" routerLinkActive="active" class="nav-item" [pTooltip]="collapsed() ? 'Nueva Tarea' : ''" tooltipPosition="right">
            <i class="pi pi-plus-circle"></i>
            @if (!collapsed()) { <span>Nueva Tarea</span> }
          </a>
        }
      </nav>

      <div class="sidebar-footer">
        @if (!collapsed()) {
          <div class="user-info">
            <p-avatar [label]="userInitials()" size="normal" />
            <span class="user-name">{{ userName() }}</span>
            <p-tag [value]="globalRole() ?? ''" severity="info" />
          </div>
        } @else {
          <p-avatar [label]="userInitials()" size="normal" [pTooltip]="userName()" tooltipPosition="right" />
        }
        <button pButton icon="pi pi-sign-out" size="small" text severity="secondary" (click)="logout()" [pTooltip]="collapsed() ? 'Cerrar sesión' : ''"></button>
      </div>
    </div>
  `,
  styles: [`
    .sidebar { width: 240px; background: #1a1a2e; display: flex; flex-direction: column; transition: width 0.3s ease; overflow: hidden; }
    .sidebar.collapsed { width: 64px; }
    .sidebar-brand { padding: 1rem; display: flex; align-items: center; justify-content: center; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .brand-text { font-weight: 700; color: #fff; font-size: 1rem; }
    .brand-icon { font-size: 1.5rem; color: #8454D1; }
    .sidebar-nav { flex: 1; display: flex; flex-direction: column; gap: 0.125rem; padding: 0.75rem 0.5rem; overflow-y: auto; }
    .nav-section { padding: 0.5rem 0.75rem 0.25rem; font-size: 0.6875rem; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; }
    .nav-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 0.75rem; color: #b0b0c3; text-decoration: none; border-radius: 8px; font-size: 0.8125rem; transition: background 0.15s, color 0.15s; white-space: nowrap; }
    .nav-item:hover { background: rgba(255,255,255,0.08); color: #fff; }
    .nav-item.active { background: #8454D1; color: #fff; }
    .nav-item i { font-size: 1rem; min-width: 1.125rem; text-align: center; }
    .sidebar-footer { padding: 0.75rem; border-top: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 0.5rem; justify-content: center; }
    .user-info { display: flex; align-items: center; gap: 0.5rem; overflow: hidden; flex: 1; }
    .user-name { font-size: 0.8125rem; color: #e0e0e0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `]
})
export class SidebarComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly tenantService = inject(TenantService);

  readonly collapsed = input(false);

  readonly globalRole = computed(() => this.authService.globalRole());

  readonly userInitials = computed(() => this.authService.currentUser()?.fullName[0]?.toUpperCase() ?? '?');
  readonly userName = computed(() => this.authService.currentUser()?.fullName ?? '');

  readonly showProjects = computed(() =>
    this.globalRole() === 'SUPER_ADMIN' || this.tenantService.projectsEnabled()
  );

  ngOnInit(): void {
    this.tenantService.fetchMyModules().subscribe();
  }

  logout(): void {
    this.authService.logout();
    window.location.href = '/login';
  }
}
