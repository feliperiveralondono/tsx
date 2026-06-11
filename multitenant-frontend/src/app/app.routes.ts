import { Routes, UrlTree } from '@angular/router';
import { inject } from '@angular/core';
import { LoginComponent } from './components/login/login.component';
import { ProjectDashboardComponent } from './components/project-dashboard/project-dashboard.component';
import { OrganizationManagerComponent } from './components/organization-manager/organization-manager.component';
import { UserManagementComponent } from './components/user-management/user-management.component';
import { EmailSettingsComponent } from './components/email-settings/email-settings.component';
import { OperationalDashboardComponent } from './components/operational-dashboard/operational-dashboard.component';
import { SetPasswordComponent } from './components/set-password/set-password.component';
import { ResetPasswordComponent } from './components/reset-password/reset-password.component';
import { SlaMatrixComponent } from './components/sla-matrix/sla-matrix.component';
import { TicketReportComponent } from './components/ticket-report/ticket-report.component';
import { SlaDefaultsComponent } from './components/sla-defaults/sla-defaults.component';
import { BusinessCalendarComponent } from './components/business-calendar/business-calendar.component';
import { EscalationRulesComponent } from './components/escalation-rules/escalation-rules.component';
import { UnifiedInboxComponent } from './components/unified-inbox/unified-inbox.component';
import { WhatsAppSettingsComponent } from './components/whatsapp-settings/whatsapp-settings.component';
import { SurveyComponent } from './components/survey/survey.component';
import { AgentTicketsComponent } from './components/agent-tickets/agent-tickets.component';
import { TicketDetailComponent } from './components/ticket-detail/ticket-detail.component';
import { CreateTicketComponent } from './components/create-ticket/create-ticket.component';
import { MyTicketsComponent } from './components/my-tickets/my-tickets.component';
import { UserTicketDetailComponent } from './components/user-ticket-detail/user-ticket-detail.component';
import { AdminLayoutComponent } from './components/admin-layout/admin-layout.component';
import { UserLayoutComponent } from './components/user-layout/user-layout.component';
import { AuthGuard } from './guards/auth.guard';
import { AuthService as OldAuthService } from './services/auth.service';
import { AuthService } from './core/services/auth.service';
import { Router } from '@angular/router';
import { permissions } from './core/utils/permissions';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'activate', component: SetPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [AuthGuard],
    children: [
      { path: '', redirectTo: '/admin/analytics', pathMatch: 'full' },
      { path: 'organizations', redirectTo: '/admin', pathMatch: 'full' },
      { path: 'users', component: UserManagementComponent },
      { path: 'email-settings', component: EmailSettingsComponent, canActivate: [() => inject(OldAuthService).isSuperAdmin() || inject(Router).createUrlTree(['/forbidden'])] },
      { path: 'analytics', component: OperationalDashboardComponent },
      { path: 'sla', component: SlaMatrixComponent },
      { path: 'calendar', component: BusinessCalendarComponent },
      { path: 'sla-defaults', component: SlaDefaultsComponent },
      { path: 'escalations', component: EscalationRulesComponent },
      { path: 'inbox', component: UnifiedInboxComponent },
      { path: 'tickets/:id', component: TicketDetailComponent },
      { path: 'whatsapp-settings', component: WhatsAppSettingsComponent },
      { path: 'my-tickets', component: AgentTicketsComponent },
      { path: 'reports', component: TicketReportComponent },
      { path: 'projects', component: ProjectDashboardComponent },
      {
        path: 'consumption',
        canActivate: [() => {
          const auth = inject(AuthService);
          const role = auth.globalRole();
          return role === 'SUPER_ADMIN' || role === 'ADMIN_EMPRESA' ? true : inject(Router).createUrlTree(['/forbidden']);
        }],
        loadComponent: () => import('./pages/admin/consumption-dashboard/consumption-dashboard.component').then(m => m.ConsumptionDashboardComponent),
      },
      // ── Scrum / Projects module (integrated into same AdminLayout) ──
      {
        path: 'scrum',
        children: [
          { path: '', redirectTo: 'projects', pathMatch: 'full' },
          {
            path: 'dashboard',
            loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
          },
          {
            path: 'projects',
            loadComponent: () => import('./pages/projects/project-list/project-list.component').then(m => m.ProjectListComponent),
          },
          {
            path: 'projects/new',
            canActivate: [() => {
              const auth = inject(AuthService);
              const role = auth.globalRole();
              return role ? permissions.canCreateProject(role) : inject(Router).createUrlTree(['/admin/scrum/projects']);
            }],
            loadComponent: () => import('./pages/projects/create-project/create-project.component').then(m => m.CreateProjectComponent),
          },
          {
            path: 'projects/:projectId/board',
            loadComponent: () => import('./pages/sprint-board/sprint-board.component').then(m => m.SprintBoardComponent),
          },
          {
            path: 'projects/:projectId',
            loadComponent: () => import('./pages/project-detail/project-detail.component').then(m => m.ProjectDetailComponent),
          },
          {
            path: 'tasks',
            loadComponent: () => import('./pages/my-tasks/my-tasks.component').then(m => m.MyTasksComponent),
          },
          {
            path: 'tasks/new',
            loadComponent: () => import('./pages/create-task/create-task.component').then(m => m.CreateTaskComponent),
          },
          {
            path: 'tasks/:taskId',
            loadComponent: () => import('./pages/task-detail/task-detail.component').then(m => m.TaskDetailComponent),
          },
          {
            path: 'super-admin',
            canActivate: [() => {
              const auth = inject(AuthService);
              return auth.globalRole() === 'SUPER_ADMIN' ? true : inject(Router).createUrlTree(['/forbidden']);
            }],
            loadComponent: () => import('./pages/admin/super-admin-dashboard/super-admin-dashboard.component').then(m => m.SuperAdminDashboardComponent),
          },
          {
            path: 'admin-empresa',
            canActivate: [() => {
              const auth = inject(AuthService);
              return auth.globalRole() === 'ADMIN_EMPRESA' ? true : inject(Router).createUrlTree(['/forbidden']);
            }],
            loadComponent: () => import('./pages/admin/admin-empresa-view/admin-empresa-view.component').then(m => m.AdminEmpresaViewComponent),
          },
          {
            path: 'reports/hours-tracking',
            loadComponent: () => import('./pages/reports/hours-tracking/hours-tracking-report.component').then(m => m.HoursTrackingReportComponent),
          },
          {
            path: 'agente',
            canActivate: [() => {
              const auth = inject(AuthService);
              return auth.globalRole() === 'AGENTE' ? true : inject(Router).createUrlTree(['/forbidden']);
            }],
            loadComponent: () => import('./pages/roles/agente-view/agente-view.component').then(m => m.AgenteViewComponent),
          },
          {
            path: 'usuario-final',
            canActivate: [() => {
              const auth = inject(AuthService);
              return auth.globalRole() === 'USUARIO_FINAL' ? true : inject(Router).createUrlTree(['/forbidden']);
            }],
            loadComponent: () => import('./pages/roles/usuario-final-view/usuario-final-view.component').then(m => m.UsuarioFinalViewComponent),
          },
        ],
      },
    ]
  },
  {
    path: 'mis-tickets',
    component: UserLayoutComponent,
    canActivate: [AuthGuard],
    children: [
      { path: '', component: MyTicketsComponent },
      { path: ':id', component: UserTicketDetailComponent }
    ]
  },
  {
    path: 'forbidden',
    loadComponent: () => import('./pages/forbidden/forbidden.component').then(m => m.ForbiddenComponent),
  },
  { path: 'create-ticket', component: CreateTicketComponent },
  { path: 'survey', component: SurveyComponent },
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }
];
