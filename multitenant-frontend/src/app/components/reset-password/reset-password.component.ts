import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen" style="background: linear-gradient(135deg, var(--surface-page) 0%, #E8E8E8 100%);">
      <div class="min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-md">

          @if (showSuccess()) {
          <div class="text-center p-8" style="background:#FFFFFF;border-radius:var(--radius-lg);">
            <div class="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style="background:var(--brand-success-light);">
              <svg class="w-8 h-8" fill="none" stroke="var(--brand-success)" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
              </svg>
            </div>
            <h2 class="text-xl font-bold mb-2" style="color:var(--neutral-700);">Contrase&ntilde;a restablecida!</h2>
            <p class="text-sm mb-6" style="color:#666;">Tu contrase&ntilde;a ha sido actualizada exitosamente.</p>
            <button (click)="goToLogin()"
                    class="w-full py-3 text-white font-semibold text-sm transition-all hover:opacity-90"
                    style="background:var(--brand-success);border-radius:var(--radius-lg);">
              Ir a iniciar sesi&oacute;n
            </button>
          </div>
          } @else if (tokenError()) {
          <div class="text-center p-8" style="background:#FFFFFF;border-radius:var(--radius-lg);">
            <div class="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style="background:var(--brand-warning);">
              <svg class="w-8 h-8" fill="none" stroke="#FF9800" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <h2 class="text-xl font-bold mb-2" style="color:var(--neutral-700);">Enlace inv&aacute;lido</h2>
            <p class="text-sm" style="color:#666;">Este enlace de recuperaci&oacute;n no es v&aacute;lido o ha expirado.</p>
          </div>
          } @else {
          <div style="background:#FFFFFF;border-radius:var(--radius-lg);overflow:hidden;">
            <div class="p-6 text-center" style="background:var(--brand-primary);">
              <div class="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3">
                <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
              </div>
              <h1 class="text-lg font-bold text-white">Restablecer contrase&ntilde;a</h1>
              <p class="text-sm text-white/70 mt-1">Crea una contrase&ntilde;a nueva para tu cuenta</p>
            </div>

            <div class="p-6">
              <div class="relative mb-4">
                <input [(ngModel)]="password" (input)="validatePassword()" type="password"
                       placeholder="******"
                       style="width:100%;padding:14px 16px;border:2px solid var(--neutral-200);border-radius:var(--radius-lg);font-size:14px;transition:border-color 0.2s;outline:none;"
                       [style.border-color]="password ? 'var(--brand-primary)' : 'var(--neutral-200)'">
              </div>

              <div class="space-y-2.5 mb-6">
                @for (r of rules; track r.label) {
                <div class="flex items-center gap-2.5 text-sm transition-all duration-200"
                     [style.color]="r.checked() ? 'var(--brand-success)' : 'var(--neutral-600)'">
                  <span class="inline-flex items-center justify-center w-4 h-4 flex-shrink-0">
                    @if (r.checked()) {
                    <svg class="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
                    </svg>
                    } @else {
                    <svg class="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" stroke-width="2"/>
                    </svg>
                    }
                  </span>
                  <span>{{ r.label }}</span>
                </div>
                }
              </div>

              <button (click)="submit()" [disabled]="!allValid() || submitting()"
                      class="w-full py-3 text-white font-semibold text-sm transition-all disabled:opacity-30 hover:opacity-90"
                      style="background:var(--brand-primary);border-radius:var(--radius-lg);">
                {{ submitting() ? 'Restableciendo...' : 'Restablecer contrase&ntilde;a' }}
              </button>

              @if (error()) {
              <p class="mt-3 text-xs text-center" style="color:var(--brand-error);">{{ error() }}</p>
              }
            </div>
          </div>
          }
        </div>
      </div>
    </div>
  `
})
export class ResetPasswordComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);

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

    this.authService.resetPassword(this.token(), this.password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.showSuccess.set(true);
      },
      error: (err) => {
        this.submitting.set(false);
        const msg = err.error?.message || err.message || '';
        if (msg.includes('Token inválido')) {
          this.tokenError.set(true);
        } else if (msg.includes('Usuario no encontrado')) {
          this.error.set('Error: El usuario no fue encontrado o está inactivo.');
        } else {
          this.error.set('Error al restablecer la contraseña. El enlace podría haber expirado.');
        }
      }
    });
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
