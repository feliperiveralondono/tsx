import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WhatsAppSettingsService, WhatsAppSettings } from '../../services/whatsapp-settings.service';

@Component({
  selector: 'app-whatsapp-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen" style="background: transparent;">
      <div class="max-w-4xl mx-auto px-6 py-8">
        <div class="flex items-center justify-between mb-8">
          <div>
            <h1 class="text-3xl font-bold" style="color: var(--neutral-700);">Configuración de WhatsApp</h1>
            <p class="mt-1" style="color: var(--neutral-500);">Credenciales de WhatsApp Business API para este tenant</p>
          </div>
        </div>

        @if (saved()) {
        <div class="mb-6 p-4 rounded-lg text-sm font-medium"
             style="background: var(--brand-success-light); color: var(--brand-success); border: 1px solid var(--brand-success);">
          Configuración guardada exitosamente
        </div>
        }

        <div class="rounded-xl p-8 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
          <h2 class="text-lg font-semibold mb-6" style="color: var(--neutral-700);">Credenciales de WhatsApp Business</h2>
          <div class="space-y-5">

            <div>
              <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">Phone Number ID</label>
              <input [(ngModel)]="form.phoneNumberId"
                     class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                     style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);"
                     placeholder="123456789012345">
              <p class="text-xs mt-1" style="color: var(--neutral-400);">ID del número de teléfono de WhatsApp Business</p>
            </div>

            <div>
              <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">API Token</label>
              <input [(ngModel)]="form.apiToken" type="password"
                     class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                     style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);"
                     placeholder="EAAA...">
              <p class="text-xs mt-1" style="color: var(--neutral-400);">Token de acceso permanente de WhatsApp Business</p>
            </div>

            <div>
              <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">Verify Token</label>
              <input [(ngModel)]="form.verifyToken"
                     class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                     style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);"
                     placeholder="tu_verify_token">
              <p class="text-xs mt-1" style="color: var(--neutral-400);">Token de verificación del webhook</p>
            </div>

            <div>
              <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">Business Account ID</label>
              <input [(ngModel)]="form.businessAccountId"
                     class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                     style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);"
                     placeholder="123456789012345">
              <p class="text-xs mt-1" style="color: var(--neutral-400);">ID de la cuenta de negocio de WhatsApp (WABA ID)</p>
            </div>

            <div class="flex items-center gap-3 py-2">
              <input [(ngModel)]="form.active" type="checkbox" id="activeCheck"
                     class="w-4 h-4 rounded" style="accent-color: var(--brand-primary);">
              <label for="activeCheck" class="text-sm font-medium" style="color: var(--neutral-500);">
                Activar WhatsApp para este tenant
              </label>
            </div>

            <div class="flex items-center gap-3 pt-4" style="border-top: 1px solid var(--surface-card-border);">
              <button (click)="save()" [disabled]="!form.phoneNumberId || !form.apiToken || saving()"
                      class="px-6 py-2.5 text-sm font-semibold rounded-lg text-white transition-all disabled:opacity-40 hover:opacity-90"
                      style="background: var(--brand-primary);">
                {{ saving() ? 'Guardando...' : 'Guardar' }}
              </button>
              @if (hasConfig()) {
              <button (click)="deleteConfig()"
                      class="px-6 py-2.5 text-sm font-semibold rounded-lg transition-all hover:opacity-90"
                      style="background: color-mix(in srgb, var(--brand-error) 10%, transparent); color: var(--brand-error);">
                Eliminar
              </button>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class WhatsAppSettingsComponent implements OnInit {
  service = inject(WhatsAppSettingsService);

  form: WhatsAppSettings = {
    phoneNumberId: '',
    apiToken: '',
    verifyToken: '',
    businessAccountId: '',
    active: false
  };
  saving = signal(false);
  saved = signal(false);
  hasConfig = signal(false);

  ngOnInit(): void {
    this.service.fetch().subscribe({
      next: s => {
        if (s) {
          this.hasConfig.set(true);
          this.form = { ...s, apiToken: '' };
        }
      },
      error: () => this.hasConfig.set(false)
    });
  }

  save(): void {
    this.saving.set(true);
    this.saved.set(false);

    const obs = this.hasConfig()
      ? this.service.update(this.form)
      : this.service.create(this.form);

    obs.subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.set(true);
        this.hasConfig.set(true);
        setTimeout(() => this.saved.set(false), 4000);
      },
      error: () => {
        this.saving.set(false);
      }
    });
  }

  deleteConfig(): void {
    if (confirm('¿Eliminar esta configuración?')) {
      this.service.delete().subscribe({
        next: () => {
          this.hasConfig.set(false);
          this.form = { phoneNumberId: '', apiToken: '', verifyToken: '', businessAccountId: '', active: false };
        }
      });
    }
  }
}
