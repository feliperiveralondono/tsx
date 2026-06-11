import { Component, inject, computed, OnInit, signal, Input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { TenantThemeService } from '../../services/tenant-theme.service';
import { PlatformService } from '../../services/platform.service';
import { TenantService } from '../../services/tenant.service';

enum Role {
  USER_FINAL = 'USER_FINAL',
  AGENTE = 'AGENTE',
  PM = 'PM',
  ADMIN_TENANT = 'ADMIN_TENANT',
  SUPER_ADMIN = 'SUPER_ADMIN'
}

interface MenuItem {
  label: string;
  route: string;
  icon: string;
  exact?: boolean;
  children?: MenuItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterModule],
  template: `
    <aside class="sidebar" [class.sidebar-closed]="!open">
      <!-- Logo -->
      <div class="logo-area">
        @if (effectiveLogoUrl(); as url) {
          <img [src]="url" alt="Logo" class="logo-img" (error)="onLogoError()">
        } @else {
          <img src="assets/tsx_logo_principal.png" alt="TSX" class="logo-img">
        }
        <span class="logo-text">{{ tenantName() }}</span>
        <span class="user-name">{{ userName() }}</span>
      </div>

      <!-- Navigation -->
      <nav class="nav-area">
        @for (group of menuGroups(); track $index) {
          @if (group.length === 0) {
            <div class="nav-divider"></div>
          } @else {
            <div class="nav-group">
              @for (item of group; track item.label) {
                @if (item.label === 'Configuraciones') {
                  <button class="nav-item nav-dropdown-toggle" (click)="toggleItem('_config')">
                    <span class="nav-icon" [innerHTML]="item.icon"></span>
                    <span class="nav-label">{{ item.label }}</span>
                    <svg class="nav-chevron" [class.chevron-open]="openItems().has('_config')" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  @if (openItems().has('_config')) {
                    <div class="nav-dropdown">
                      @for (sub of configItems(); track sub.label) {
                        <a
                          [routerLink]="sub.route"
                          routerLinkActive="nav-sub-active"
                          [routerLinkActiveOptions]="{ exact: sub.exact ?? false }"
                          class="nav-sub-item">
                          <span class="nav-icon" [innerHTML]="sub.icon"></span>
                          <span class="nav-label">{{ sub.label }}</span>
                        </a>
                      }
                    </div>
                  }
                } @else if (item.children && item.children.length > 0) {
                  <button class="nav-item nav-dropdown-toggle" (click)="toggleItem(item.label)">
                    <span class="nav-icon" [innerHTML]="item.icon"></span>
                    <span class="nav-label">{{ item.label }}</span>
                    <svg class="nav-chevron" [class.chevron-open]="openItems().has(item.label)" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  @if (openItems().has(item.label)) {
                    <div class="nav-dropdown">
                      @for (child of item.children; track child.label) {
                        @if (child.children && child.children.length > 0) {
                          <button class="nav-sub-item nav-dropdown-toggle" (click)="toggleItem(child.label)">
                            <span class="nav-icon" [innerHTML]="child.icon"></span>
                            <span class="nav-label">{{ child.label }}</span>
                            <svg class="nav-chevron" [class.chevron-open]="openItems().has(child.label)" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <polyline points="6 9 12 15 18 9"/>
                            </svg>
                          </button>
                          @if (openItems().has(child.label)) {
                            <div class="nav-dropdown" style="padding-left: 8px;">
                              @for (subchild of child.children; track subchild.label) {
                                <a
                                  [routerLink]="subchild.route"
                                  routerLinkActive="nav-sub-active"
                                  [routerLinkActiveOptions]="{ exact: subchild.exact ?? false }"
                                  class="nav-sub-item">
                                  <span class="nav-icon" [innerHTML]="subchild.icon"></span>
                                  <span class="nav-label">{{ subchild.label }}</span>
                                </a>
                              }
                            </div>
                          }
                        } @else {
                          <a
                            [routerLink]="child.route"
                            routerLinkActive="nav-sub-active"
                            [routerLinkActiveOptions]="{ exact: child.exact ?? false }"
                            class="nav-sub-item">
                            <span class="nav-icon" [innerHTML]="child.icon"></span>
                            <span class="nav-label">{{ child.label }}</span>
                          </a>
                        }
                      }
                    </div>
                  }
                } @else {
                  <a
                    [routerLink]="item.route"
                    routerLinkActive="nav-item-active"
                    [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
                    class="nav-item"
                    [class.nav-item-exact]="item.exact">
                    <span class="nav-icon" [innerHTML]="item.icon"></span>
                    <span class="nav-label">{{ item.label }}</span>
                  </a>
                }
              }
            </div>
          }
        }
      </nav>

      <!-- Bottom fixed -->
      <div class="bottom-area">
        <a class="bottom-item" href="#">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <span>Soporte</span>
        </a>
        <button class="bottom-item logout-btn" (click)="logout()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--brand-error)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span class="logout-label">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: var(--sidebar-width);
      height: 100vh;
      display: flex;
      flex-direction: column;
      background: var(--surface-card);
      border-right: 1px solid var(--surface-card-border);
      font-family: var(--font-primary);
      flex-shrink: 0;
      overflow: hidden;
      transition: width 0.3s ease;
    }
    .sidebar.sidebar-closed {
      width: 0;
      padding: 0;
      border-right: none;
    }
    @media (max-width: 768px) {
      .sidebar {
        position: fixed;
        left: 0;
        top: 0;
        z-index: 40;
        height: 100vh;
        width: var(--sidebar-width) !important;
        transform: translateX(0);
        transition: transform 0.3s ease;
      }
      .sidebar.sidebar-closed {
        width: var(--sidebar-width) !important;
        padding: revert;
        border-right: revert;
        transform: translateX(-100%);
      }
    }
    .logo-area {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 24px 20px 20px;
      border-bottom: 1px solid var(--surface-card-border);
    }
    .logo-img {
      width: 180px;
      height: auto;
      max-height: 160px;
      object-fit: contain;
    }
    .logo-text {
      font-size: 22px;
      font-weight: 700;
      color: var(--neutral-700);
      letter-spacing: -0.5px;
    }
    .user-name {
      font-size: 13px;
      font-weight: 500;
      color: var(--neutral-500);
    }
    .nav-area {
      flex: 1;
      overflow-y: auto;
      padding: 12px 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .nav-divider {
      height: 1px;
      background: var(--surface-card-border);
      margin: 6px 10px;
    }
    .nav-group {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      border-radius: var(--radius-lg);
      text-decoration: none;
      font-size: var(--text-base);
      font-weight: 500;
      color: var(--neutral-600);
      transition: background 0.15s;
      cursor: pointer;
    }
    .nav-item:hover {
      background: var(--sidebar-hover);
    }
    .nav-item-active {
      background: var(--sidebar-active);
      color: var(--neutral-700);
      font-weight: 600;
    }
    .nav-item-active .nav-icon {
      color: var(--brand-primary);
    }
    .nav-icon {
      width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: var(--neutral-600);
    }
    .nav-item-active .nav-icon {
      color: var(--brand-primary);
    }
    .nav-label {
      line-height: 1;
    }
    .nav-dropdown-toggle {
      width: 100%;
      background: none;
      border: none;
      font-family: var(--font-primary);
      font-size: var(--text-base);
      font-weight: 500;
      color: var(--neutral-600);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      border-radius: var(--radius-lg);
      transition: background 0.15s;
      text-align: left;
    }
    .nav-dropdown-toggle:hover {
      background: var(--sidebar-hover);
    }
    .nav-chevron {
      margin-left: auto;
      transition: transform 0.2s;
      flex-shrink: 0;
      color: var(--neutral-500);
    }
    .nav-chevron.chevron-open {
      transform: rotate(180deg);
    }
    .nav-dropdown {
      display: flex;
      flex-direction: column;
      gap: 1px;
      padding-left: 16px;
      margin-bottom: 2px;
    }
    .nav-sub-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 14px;
      border-radius: var(--radius-lg);
      text-decoration: none;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--neutral-500);
      transition: background 0.15s, color 0.15s;
      cursor: pointer;
    }
    .nav-sub-item:hover {
      background: var(--sidebar-hover);
      color: var(--neutral-700);
    }
    .nav-sub-active {
      background: var(--sidebar-active);
      color: var(--neutral-700);
      font-weight: 600;
    }
    .nav-sub-active .nav-icon {
      color: var(--brand-primary);
    }
    .bottom-area {
      border-top: 1px solid var(--surface-card-border);
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex-shrink: 0;
    }
    .bottom-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      border-radius: var(--radius-lg);
      text-decoration: none;
      font-size: var(--text-base);
      font-weight: 500;
      color: var(--neutral-600);
      transition: background 0.15s;
      cursor: pointer;
      background: none;
      border: none;
      width: 100%;
      text-align: left;
      font-family: var(--font-primary);
    }
    .bottom-item:hover {
      background: var(--sidebar-hover);
    }
    .logout-btn:hover {
      background: var(--sidebar-logout-hover);
    }
    .logout-label {
      color: var(--brand-error);
    }
  `]
})
export class SidebarComponent implements OnInit {
  @Input() open = true;

  private auth = inject(AuthService);
  private theme = inject(TenantThemeService);

  private platform = inject(PlatformService);
  private tenantService = inject(TenantService);

  readonly logoLoadError = signal(false);
  readonly effectiveLogoUrl = computed(() => {
    if (this.logoLoadError()) return null;
    return this.theme.logoUrl() ?? this.platform.platformLogoUrl();
  });
  readonly tenantName = this.theme.tenantName;

  onLogoError(): void {
    this.logoLoadError.set(true);
  }
  readonly userName = computed(() => {
    const username = this.auth.user()?.username ?? '';
    const localPart = username.split('@')[0];
    const firstName = localPart.split('.')[0];
    return firstName.charAt(0).toUpperCase() + firstName.slice(1);
  });
  readonly openItems = signal(new Set<string>());

  toggleItem(key: string): void {
    this.openItems.update(s => {
      const next = new Set(s);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  readonly configItems = computed<MenuItem[]>(() => {
    const items: MenuItem[] = [
      { label: 'SLA', route: '/admin/sla', icon: SVG_SLA },
      { label: 'Calendario', route: '/admin/calendar', icon: SVG_CALENDAR },
      { label: 'Escalaciones', route: '/admin/escalations', icon: SVG_ESCALATIONS },
      { label: 'WhatsApp', route: '/admin/whatsapp-settings', icon: SVG_WHATSAPP },
      { label: 'Consumo & Cuotas', route: '/admin/consumption', icon: SVG_CONSUMPTION }
    ];
    if (this.auth.isSuperAdmin()) {
      items.splice(3, 0, { label: 'Correo', route: '/admin/email-settings', icon: SVG_EMAIL });
    }
    return items;
  });

  ngOnInit(): void {
    if (this.auth.isLoggedIn() && !this.theme.config()) {
      this.theme.loadFromAuth();
    }
    if (this.auth.isLoggedIn()) {
      this.tenantService.fetchMyModules().subscribe();
    }
  }

  private readonly roleMenuMap: Record<Role, MenuItem[][]> = {
    [Role.USER_FINAL]: [
      [
        { label: 'Mis Tickets', route: '/mis-tickets', exact: true, icon: SVG_TICKET },
        { label: 'Centro de Ayuda', route: '/mis-tickets/help', icon: SVG_HELP }
      ]
    ],
    [Role.AGENTE]: [
      [
        { label: 'Dashboard Operativo', route: '/admin/analytics', icon: SVG_DASHBOARD },
        { label: 'Mesa de ayuda', route: '', icon: SVG_HELPDESK, children: [
          { label: 'Mis Tickets', route: '/admin/my-tickets', icon: SVG_TICKET }
        ]},
        { label: 'Proyectos', route: '', icon: SVG_PROJECTS, children: [
          { label: 'Ver Proyectos', route: '/admin/scrum/projects', icon: SVG_PROJECTS },
          { label: 'Reportes', route: '', icon: SVG_REPORT, children: [
            { label: 'Seguimiento de Horas', route: '/admin/scrum/reports/hours-tracking', icon: SVG_CLOCK }
          ]}
        ]}
      ]
    ],
    [Role.PM]: [
      [
        { label: 'Proyectos', route: '', icon: SVG_PROJECTS, children: [
          { label: 'Ver Proyectos', route: '/admin/scrum/projects', icon: SVG_PROJECTS },
          { label: 'Reportes', route: '', icon: SVG_REPORT, children: [
            { label: 'Seguimiento de Horas', route: '/admin/scrum/reports/hours-tracking', icon: SVG_CLOCK }
          ]}
        ]}
      ]
    ],
    [Role.ADMIN_TENANT]: [
      [
        { label: 'Dashboard Operativo', route: '/admin/analytics', icon: SVG_DASHBOARD },
        { label: 'Mesa de ayuda', route: '', icon: SVG_HELPDESK, children: [
          { label: 'Mis Tickets', route: '/admin/my-tickets', icon: SVG_TICKET },
          { label: 'Reportes', route: '/admin/reports', icon: SVG_REPORT }
        ]},
        { label: 'Proyectos', route: '', icon: SVG_PROJECTS, children: [
          { label: 'Ver Proyectos', route: '/admin/scrum/projects', icon: SVG_PROJECTS },
          { label: 'Reportes', route: '', icon: SVG_REPORT, children: [
            { label: 'Seguimiento de Horas', route: '/admin/scrum/reports/hours-tracking', icon: SVG_CLOCK }
          ]}
        ]}
      ],
      [],
      [
        { label: 'Gestión de Usuarios', route: '/admin/users', icon: SVG_USERS },
        { label: 'Configuraciones', route: '', icon: SVG_SETTINGS }
      ]
    ],
    [Role.SUPER_ADMIN]: [
      [
        { label: 'Dashboard Operativo', route: '/admin/analytics', icon: SVG_DASHBOARD },
        { label: 'Mis Tickets', route: '/admin/my-tickets', icon: SVG_TICKET },
        { label: 'Bandeja de entrada', route: '/admin/inbox', icon: SVG_INBOX },
        { label: 'Analíticas', route: '/admin/analytics', icon: SVG_ANALYTICS },
        { label: 'Reportes', route: '/admin/reports', icon: SVG_REPORT },
        { label: 'Proyectos', route: '', icon: SVG_PROJECTS, children: [
          { label: 'Ver Proyectos', route: '/admin/scrum/projects', icon: SVG_PROJECTS },
          { label: 'Reportes', route: '', icon: SVG_REPORT, children: [
            { label: 'Seguimiento de Horas', route: '/admin/scrum/reports/hours-tracking', icon: SVG_CLOCK }
          ]}
        ]},
        { label: 'Consumo & Cuotas', route: '/admin/consumption', icon: SVG_CONSUMPTION }
      ],
      [],
      [
        { label: 'Gestión de Usuarios', route: '/admin/users', icon: SVG_USERS },
        { label: 'Configuraciones', route: '', icon: SVG_SETTINGS }
      ],
      [],
      [
        { label: 'Empresas', route: '/admin', exact: true, icon: SVG_COMPANY },
        { label: 'Configuración SLA', route: '/admin/sla-defaults', icon: SVG_SLA_CONFIG }
      ]
    ]
  };

  readonly showProjects = computed(() =>
    this.auth.isSuperAdmin() || this.tenantService.projectsEnabled()
  );

  readonly menuGroups = computed(() => {
    if (!this.auth.isLoggedIn()) return [];
    const role = this.resolveRole();
    const groups = role ? (this.roleMenuMap[role] ?? []) : [];
    if (this.showProjects()) return groups;
    return groups.map(group =>
      group.filter(item => item.label !== 'Proyectos')
    );
  });

  private resolveRole(): Role | null {
    const user = this.auth.user();
    if (!user) return null;
    const roles = user.roles;
    if (roles.includes('SUPER_ADMIN')) return Role.SUPER_ADMIN;
    if (roles.includes('ADMIN_EMPRESA') || roles.includes('ADMIN') || roles.includes('PO')) return Role.ADMIN_TENANT;
    if (roles.includes('PM')) return Role.PM;
    if (roles.includes('AGENTE') || roles.includes('DEVELOPER')) return Role.AGENTE;
    return Role.USER_FINAL;
  }

  logout(): void {
    this.auth.logout();
    window.location.href = '/login';
  }
}

/* ── SVG icons ── */
const SVG_TICKET = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`;
const SVG_INBOX = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-5l-2 3H9l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"/></svg>`;
const SVG_ANALYTICS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`;
const SVG_USERS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`;
const SVG_SLA = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
const SVG_CALENDAR = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
const SVG_ESCALATIONS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>`;
const SVG_EMAIL = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`;
const SVG_WHATSAPP = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>`;
const SVG_COMPANY = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;
const SVG_ORGANIZATION = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16"/><path d="M3 21h18"/><path d="M9 7h1v1H9zM9 11h1v1H9zM9 15h1v1H9zM14 7h1v1h-1zM14 11h1v1h-1zM14 15h1v1h-1z"/></svg>`;
const SVG_SLA_CONFIG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.32 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`;
const SVG_HELP = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
const SVG_HELPDESK = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-5l-2 3H9l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"/></svg>`;
const SVG_REPORT = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`;
const SVG_SETTINGS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.32 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`;
const SVG_PROJECTS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6"/><path d="M9 16h6"/></svg>`;
const SVG_CLOCK = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
const SVG_CONSUMPTION = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="10" width="4" height="10" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><rect x="17" y="7" width="4" height="13" rx="1"/></svg>`;
const SVG_DASHBOARD = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`;
