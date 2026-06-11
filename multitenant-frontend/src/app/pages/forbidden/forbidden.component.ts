import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterModule, ButtonModule],
  template: `
    <div class="forbidden">
      <i class="pi pi-lock forbidden-icon"></i>
      <h1 class="forbidden-title">Acceso Denegado</h1>
      <p class="forbidden-desc">No tienes permisos para ver esta página.</p>
      <button pButton label="Volver al Dashboard" routerLink="/dashboard"></button>
    </div>
  `,
  styles: [`
    .forbidden { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; gap: 1rem; color: #6b7280; }
    .forbidden-icon { font-size: 4rem; color: #9ca3af; }
    .forbidden-title { font-size: 1.75rem; font-weight: 700; color: #1f2937; }
    .forbidden-desc { font-size: 1rem; color: #6b7280; }
  `]
})
export class ForbiddenComponent {}
