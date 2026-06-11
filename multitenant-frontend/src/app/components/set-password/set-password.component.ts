import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ActivationService } from '../../services/activation.service';

@Component({
  selector: 'app-set-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center p-4" style="background: linear-gradient(135deg, var(--surface-page) 0%, #E8E8E8 100%);">
      <div class="w-full max-w-md">

        <ng-container *ngIf="showSuccess(); else notSuccess">
        <div class="text-center p-8" style="background:#FFFFFF;border-radius:var(--radius-lg);">
          <div class="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style="background:var(--brand-success-light);">
            <svg class="w-8 h-8" fill="none" stroke="var(--brand-success)" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
            </svg>
          </div>
          <h2 class="text-xl font-bold mb-2" style="color:var(--neutral-700);">Contrase&ntilde;a establecida!</h2>
          <p class="text-sm mb-6" style="color:#666;">Tu cuenta ha sido activada exitosamente. Ahora puedes iniciar sesi&oacute;n.</p>
          <button (click)="goToLogin()"
                  class="w-full py-3 text-white font-semibold text-sm transition-all hover:opacity-90"
                  style="background:var(--brand-success);border-radius:var(--radius-lg);">
            Ir a iniciar sesi&oacute;n
          </button>
        </div>
        </ng-container>

        <ng-template #notSuccess>
        <ng-container *ngIf="tokenError(); else passwordForm">
        <div class="text-center p-8" style="background:#FFFFFF;border-radius:var(--radius-lg);">
          <div class="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style="background:var(--brand-warning);">
            <svg class="w-8 h-8" fill="none" stroke="#FF9800" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <h2 class="text-xl font-bold mb-2" style="color:var(--neutral-700);">Enlace inv&aacute;lido</h2>
          <p class="text-sm" style="color:#666;">Este enlace de activaci&oacute;n no es v&aacute;lido o ha expirado. Solicita una nueva invitaci&oacute;n.</p>
        </div>
        </ng-container>
        </ng-template>

        <ng-template #passwordForm>
        <div style="background:#FFFFFF;border-radius:var(--radius-lg);overflow:hidden;">
          <div class="p-6 text-center" style="background:var(--brand-primary);">
            <div class="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3">
              <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
              </svg>
            </div>
            <h1 class="text-lg font-bold text-white">Establece tu contrase&ntilde;a</h1>
            <p class="text-sm text-white/70 mt-1">Crea una contrase&ntilde;a segura para tu cuenta</p>
          </div>

          <div class="p-6">
            <div class="relative mb-4">
              <input [(ngModel)]="password" (input)="validatePassword()" type="password"
                     placeholder="******"
                     style="width:100%;padding:14px 16px;border:2px solid var(--neutral-200);border-radius:var(--radius-lg);font-size:14px;transition:border-color 0.2s;outline:none;"
                     [style.border-color]="password ? 'var(--brand-primary)' : 'var(--neutral-200)'">
            </div>

            <div class="space-y-2.5 mb-6">
              <ng-container *ngFor="let r of rules">
              <div class="flex items-center gap-2.5 text-sm transition-all duration-200"
                   [style.color]="r.checked() ? 'var(--brand-success)' : 'var(--neutral-600)'">
                <span class="inline-flex items-center justify-center w-4 h-4 flex-shrink-0">
                  <svg class="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                       [style.display]="r.checked() ? 'block' : 'none'">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
                  </svg>
                  <svg class="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                       [style.display]="r.checked() ? 'none' : 'block'">
                    <circle cx="12" cy="12" r="10" stroke-width="2"/>
                  </svg>
                </span>
                <span>{{ r.label }}</span>
              </div>
              </ng-container>
            </div>

            <button (click)="submit()" [disabled]="!allValid() || submitting()"
                    class="w-full py-3 text-white font-semibold text-sm transition-all disabled:opacity-30 hover:opacity-90"
                    style="background:var(--brand-primary);border-radius:var(--radius-lg);">
              {{ submitting() ? 'Activando...' : 'Activar cuenta' }}
            </button>

            <p class="mt-3 text-xs text-center" style="color:var(--brand-error);"
               *ngIf="error()">{{ error() }}</p>
          </div>
        </div>
        </ng-template>
      </div>
    </div>
  `
})
export class SetPasswordComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private activationService = inject(ActivationService);

  token = signal('');
  password = '';
  submitting = signal(false);
  showSuccess = signal(false);
  tokenError = signal(false);
  error = signal('');

  rules = [
    { label: 'Mínimo 8 caracteres', checked: signal(false) },
    { label: 'Una mayúscula', checked: signal(false) },
    { label: 'Un número', checked: signal(false) }
  ];

  ngOnInit(): void {
    const t = this.route.snapshot.queryParamMap.get('token');
    if (t) {
      this.token.set(t);
    } else {
      this.tokenError.set(true);
    }
  }

  validatePassword(): void {
    this.rules[0].checked.set(this.password.length >= 8);
    this.rules[1].checked.set(/[A-Z]/.test(this.password));
    this.rules[2].checked.set(/\d/.test(this.password));
  }

  allValid(): boolean {
    return this.rules.every(r => r.checked());
  }

  submit(): void {
    if (!this.allValid() || !this.token()) return;
    this.submitting.set(true);
    this.error.set('');

    this.activationService.activate(this.token(), this.password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.showSuccess.set(true);
      },
      error: (err) => {
        this.submitting.set(false);
        const msg = err.error?.message || err.message || '';
        if (msg.includes('Invalid activation token') || msg.includes('Invalid token type')) {
          this.tokenError.set(true);
        } else if (msg.includes('User not found or already activated')) {
          this.error.set('Error: El usuario ya fue activado o no existe.');
        } else {
          this.error.set('Error al activar la cuenta. El enlace podría haber expirado.');
        }
      }
    });
  }

  trackByLabel(_index: number, r: { label: string }): string {
    return r.label;
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
