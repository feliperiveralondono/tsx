import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterModule],
  template: `
    <div class="admin-page">
      <h1>Panel de Administración</h1>
      <p>Rol actual: {{ authService.globalRole() }}</p>
      <a routerLink="/dashboard" class="btn-link">← Dashboard</a>
    </div>
  `,
  styles: [`
    .admin-page { padding: 2rem; }
    h1 { font-size: 1.5rem; color: #1a1a2e; }
    p { color: #8B8799; margin: 0.5rem 0 1.5rem; }
    .btn-link { color: #8454D1; text-decoration: none; font-weight: 600; }
  `]
})
export class AdminComponent {
  readonly authService = new AuthService();
}
