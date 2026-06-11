import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterModule],
  template: `
    <div class="login-page">
      <div class="login-card">
        <h1>TSX Proyectos</h1>
        <p class="subtitle">Inicia sesión para continuar</p>
        <button class="btn-primary" routerLink="/dashboard">Acceder (mock)</button>
      </div>
    </div>
  `,
  styles: [`
    .login-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #f5f5f7; }
    .login-card { background: #fff; border-radius: 16px; padding: 2.5rem; text-align: center; box-shadow: 0 4px 24px rgba(0,0,0,0.08); max-width: 400px; width: 100%; }
    h1 { font-size: 1.5rem; font-weight: 700; color: #1a1a2e; margin-bottom: 0.25rem; }
    .subtitle { color: #8B8799; font-size: 0.875rem; margin-bottom: 1.5rem; }
    .btn-primary { background: #8454D1; color: #fff; border: none; padding: 0.75rem 2rem; border-radius: 10px; font-size: 0.875rem; font-weight: 600; cursor: pointer; }
    .btn-primary:hover { background: #7343C0; }
  `]
})
export class LoginComponent {}
