import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { AuthService } from '../../../core/services/auth.service';
import { MOCK_USERS_BY_ROLE } from '../../../core/mocks/mock-users';
import { environment } from '../../../../environments/environment';

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: '#dc2626',
  ADMIN_EMPRESA: '#ea580c',
  AGENTE_PM: '#7c3aed',
  AGENTE_PO: '#2563eb',
  AGENTE_DEV: '#059669',
  AGENTE: '#0891b2',
  USUARIO_FINAL: '#6b7280',
};

const ROLE_OPTIONS = Object.entries(MOCK_USERS_BY_ROLE).map(([key, user]) => ({
  label: `${user.fullName} (${key})`,
  value: key,
}));

@Component({
  selector: 'app-dev-role-switcher',
  standalone: true,
  imports: [FormsModule, SelectModule, TagModule, ButtonModule, CardModule],
  template: `
    @if (isDev) {
      <div class="dev-switcher">
        <button
          pButton
          icon="pi pi-users"
          class="p-button-rounded p-button-sm"
          (click)="expanded.set(!expanded())"
          pTooltip="Dev: cambiar rol"
        ></button>

        @if (expanded()) {
          <div class="dev-panel">
            <p-card>
              <div class="panel-body">
                <p class="current-user">
                  <strong>{{ currentUser()?.fullName }}</strong>
                </p>
                <p-tag
                  [value]="currentUser()?.globalRole ?? ''"
                  [style]="{ background: ROLE_COLORS[currentUser()?.globalRole ?? ''] }"
                />

                <p-select
                  [options]="ROLE_OPTIONS"
                  [(ngModel)]="selectedRole"
                  (onChange)="onRoleChange($event.value)"
                  placeholder="Seleccionar rol…"
                  styleClass="w-full"
                />
              </div>
            </p-card>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .dev-switcher { position: fixed; bottom: 1rem; right: 1rem; z-index: 9999; }
    .dev-panel { position: absolute; bottom: 3rem; right: 0; width: 280px; }
    .panel-body { display: flex; flex-direction: column; gap: 0.75rem; }
    .current-user { font-size: 0.875rem; margin: 0; color: #1a1a2e; }
  `]
})
export class DevRoleSwitcherComponent {
  private readonly auth = inject(AuthService);

  readonly isDev = !environment.production;
  readonly expanded = signal(false);
  readonly currentUser = this.auth.currentUser;
  readonly ROLE_COLORS = ROLE_COLORS;
  readonly ROLE_OPTIONS = ROLE_OPTIONS;

  selectedRole: string = 'SUPER_ADMIN';

  onRoleChange(value: string): void {
    const user = MOCK_USERS_BY_ROLE[value];
    if (user) {
      this.auth.switchUser(user);
    }
  }
}
