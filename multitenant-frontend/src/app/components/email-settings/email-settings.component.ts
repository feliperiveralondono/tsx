import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmailSettingsService, EmailSettings, ProviderInfo, ProviderField } from '../../services/email-settings.service';

const DIRECT_FIELDS = new Set(['smtpHost', 'smtpPort', 'smtpUsername', 'smtpPassword']);

const FALLBACK_PROVIDERS: ProviderInfo[] = [
  {
    code: 'AWS_SES', name: 'AWS SES', host: 'email-smtp.us-east-1.amazonaws.com', port: 587,
    fields: [
      { key: 'smtpUsername', label: 'Access Key ID', type: 'text', required: true, placeholder: 'AKIA...', defaultValue: '' },
      { key: 'smtpPassword', label: 'Secret Access Key', type: 'password', required: true, placeholder: '', defaultValue: '' },
      { key: 'region', label: 'AWS Region', type: 'select', required: true, placeholder: '', defaultValue: 'us-east-1',
        options: ['us-east-1','us-east-2','us-west-1','us-west-2','eu-west-1','eu-central-1','ap-southeast-1','ap-southeast-2','ap-northeast-1','sa-east-1'] }
    ]
  },
  {
    code: 'SENDGRID', name: 'SendGrid', host: 'smtp.sendgrid.net', port: 587,
    fields: [
      { key: 'smtpUsername', label: 'Usuario SMTP', type: 'text', required: true, placeholder: '', defaultValue: 'apikey' },
      { key: 'smtpPassword', label: 'API Key de SendGrid', type: 'password', required: true, placeholder: '', defaultValue: '' }
    ]
  },
  {
    code: 'MAILGUN', name: 'Mailgun', host: 'smtp.mailgun.org', port: 587,
    fields: [
      { key: 'smtpUsername', label: 'SMTP Login', type: 'text', required: true, placeholder: '', defaultValue: '' },
      { key: 'smtpPassword', label: 'SMTP Password', type: 'password', required: true, placeholder: '', defaultValue: '' }
    ]
  },
  {
    code: 'MAILCHIMP', name: 'Mailchimp Mandrill', host: 'smtp.mandrillapp.com', port: 587,
    fields: [
      { key: 'smtpUsername', label: 'Mandrill Username', type: 'text', required: true, placeholder: '', defaultValue: '' },
      { key: 'smtpPassword', label: 'API Key de Mandrill', type: 'password', required: true, placeholder: '', defaultValue: '' }
    ]
  },
  {
    code: 'POSTMARK', name: 'Postmark', host: 'smtp.postmarkapp.com', port: 587,
    fields: [
      { key: 'smtpUsername', label: 'API Token', type: 'text', required: true, placeholder: '', defaultValue: '' },
      { key: 'smtpPassword', label: 'API Token', type: 'password', required: true, placeholder: '', defaultValue: '' }
    ]
  },
  {
    code: 'BREVO', name: 'Brevo (Sendinblue)', host: 'smtp-relay.brevo.com', port: 587,
    fields: [
      { key: 'smtpUsername', label: 'Brevo Login', type: 'text', required: true, placeholder: '', defaultValue: '' },
      { key: 'smtpPassword', label: 'Brevo Password', type: 'password', required: true, placeholder: '', defaultValue: '' }
    ]
  },
  {
    code: 'SMTP', name: 'SMTP Genérico', host: '', port: 587,
    fields: [
      { key: 'smtpHost', label: 'Host SMTP', type: 'text', required: true, placeholder: 'smtp.ejemplo.com', defaultValue: '' },
      { key: 'smtpPort', label: 'Puerto SMTP', type: 'number', required: false, placeholder: '', defaultValue: '587' },
      { key: 'smtpUsername', label: 'Usuario SMTP', type: 'text', required: false, placeholder: '', defaultValue: '' },
      { key: 'smtpPassword', label: 'Contraseña SMTP', type: 'password', required: false, placeholder: '', defaultValue: '' }
    ]
  }
];

@Component({
  selector: 'app-email-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen" style="background: transparent;">
      <div class="max-w-4xl mx-auto px-6 py-8">
        <div class="flex items-center justify-between mb-8">
          <div>
            <h1 class="text-3xl font-bold" style="color: var(--neutral-700);">Configuración de Correo</h1>
            <p class="mt-1" style="color: var(--neutral-500);">Proveedor de correo para notificaciones de la plataforma</p>
          </div>
        </div>

        @if (saved()) {
        <div class="mb-6 p-4 rounded-lg text-sm font-medium"
             style="background: var(--brand-success-light); color: var(--brand-success); border: 1px solid var(--brand-success);">
          Configuración guardada exitosamente
        </div>
        }

        @if (testResult()) {
        <div class="mb-6 p-4 rounded-lg text-sm font-medium"
             [style.background]="testSuccess() ? 'var(--brand-success-light)' : 'color-mix(in srgb, var(--brand-error) 10%, transparent)'"
             [style.color]="testSuccess() ? 'var(--brand-success)' : 'var(--brand-error)'"
             [style.border-color]="testSuccess() ? 'var(--brand-success)' : 'color-mix(in srgb, var(--brand-error) 30%, transparent)'"
             style="border: 1px solid;">
          {{ testResult() }}
        </div>
        }

        <!-- Active config info card -->
        <div class="rounded-xl p-6 border mb-8" style="background: var(--surface-card); border-color: var(--surface-card-border);">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-semibold" style="color: var(--neutral-700);">Configuración activa actual</h3>
            @if (activeConfig(); as cfg) {
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                    style="background: var(--brand-success-light); color: var(--brand-success); border: 1px solid var(--brand-success);">
                <span class="w-2 h-2 rounded-full" style="background: var(--brand-success);"></span>
                Activo
              </span>
            } @else {
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                    style="background: rgba(255, 204, 0, 0.1); color: var(--brand-warning); border: 1px solid rgba(255, 204, 0, 0.3);">
                Sin configurar
              </span>
            }
          </div>

          @if (activeConfig(); as cfg) {
            <div class="grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
              <div>
                <span class="text-xs font-medium" style="color: var(--neutral-500);">Proveedor</span>
                <p class="mt-0.5 font-semibold" style="color: var(--neutral-700);">{{ providerName(cfg.provider) }}</p>
              </div>
              <div>
                <span class="text-xs font-medium" style="color: var(--neutral-500);">Host SMTP</span>
                <p class="mt-0.5" style="color: var(--neutral-700);">{{ cfg.smtpHost }}</p>
              </div>
              <div>
                <span class="text-xs font-medium" style="color: var(--neutral-500);">Puerto</span>
                <p class="mt-0.5" style="color: var(--neutral-700);">{{ cfg.smtpPort }}</p>
              </div>
              <div>
                <span class="text-xs font-medium" style="color: var(--neutral-500);">Correo remitente</span>
                <p class="mt-0.5" style="color: var(--neutral-700);">{{ cfg.fromEmail }}</p>
              </div>
            </div>
          } @else {
            <p class="text-sm" style="color: var(--neutral-500);">
              No hay ninguna configuración de correo activa. Configura un proveedor a continuación para habilitar el envío de correos.
            </p>
          }
        </div>

        <div class="rounded-xl p-8 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
          <h2 class="text-lg font-semibold mb-6" style="color: var(--neutral-700);">{{ hasConfig() ? 'Editar proveedor' : 'Configurar proveedor' }}</h2>
          <div class="space-y-5">

            <div>
              <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">Proveedor</label>
              <select [ngModel]="form.provider" (ngModelChange)="onProviderChange($event)"
                      class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                      style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);">
                <option value="" disabled>Seleccionar proveedor</option>
                @for (p of providers; track p.code) {
                <option [value]="p.code">{{ p.name }}</option>
                }
              </select>
              @if (providersError) {
              <p class="text-xs mt-1" style="color: var(--brand-error);">{{ providersError }}</p>
              }
            </div>

            @for (field of selectedFields; track field.key) {
            <div>
              <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">{{ field.label }}</label>
              @if (field.type === 'select') {
              <select [ngModel]="getFieldValue(field.key)" (ngModelChange)="onFieldChange(field.key, $event)"
                      class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                      style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);">
                <option value="" disabled>Seleccionar {{ field.label }}</option>
                @for (opt of field.options; track opt) {
                <option [value]="opt">{{ opt }}</option>
                }
              </select>
              } @else {
              <input [type]="field.type" [ngModel]="getFieldValue(field.key)" (ngModelChange)="onFieldChange(field.key, $event)"
                     class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                     style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);"
                     [placeholder]="field.placeholder">
              }
            </div>
            }

            <div>
              <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">Correo remitente</label>
              <input [(ngModel)]="form.fromEmail"
                     class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                     style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);"
                     placeholder="notificaciones@tudominio.com">
            </div>

            <div>
              <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">Nombre remitente</label>
              <input [(ngModel)]="form.fromName"
                     class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                     style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);"
                     placeholder="TSX Notificaciones">
            </div>

            <div class="flex items-center gap-3 py-2">
              <input [(ngModel)]="form.active" type="checkbox" id="activeCheck"
                     class="w-4 h-4 rounded" style="accent-color: var(--brand-primary);">
              <label for="activeCheck" class="text-sm font-medium" style="color: var(--neutral-500);">
                Activar este proveedor
              </label>
            </div>

            <div class="flex items-center gap-3 pt-4" style="border-top: 1px solid var(--surface-card-border);">
              <button (click)="save()" [disabled]="!form.provider || !form.smtpHost || saving()"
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
              <button (click)="sendTest()" [disabled]="!form.provider || !form.smtpHost || !testEmail || testing()"
                      class="px-6 py-2.5 text-sm font-semibold rounded-lg transition-all disabled:opacity-40 hover:opacity-90"
                      style="background: var(--surface-card-border); color: var(--brand-success);">
                {{ testing() ? 'Enviando...' : 'Enviar prueba a' }}
              </button>
              <input [(ngModel)]="testEmail"
                     class="flex-1 px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                     style="background: transparent; border-color: var(--surface-card-border); color: var(--neutral-700);"
                     placeholder="correo@prueba.com">
            </div>
          </div>
        </div>

        @if (activeConfig(); as cfg) {
        <div class="rounded-xl p-6 border mt-8" style="background: var(--surface-card); border-color: var(--surface-card-border);">
          <h3 class="text-base font-semibold mb-4" style="color: var(--neutral-700);">Detalle del proveedor configurado</h3>
          <div class="grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
            <div>
              <span class="text-xs font-medium" style="color: var(--neutral-500);">Proveedor</span>
              <p class="mt-0.5 font-semibold" style="color: var(--neutral-700);">{{ providerName(cfg.provider) }}</p>
            </div>
            <div>
              <span class="text-xs font-medium" style="color: var(--neutral-500);">Host SMTP</span>
              <p class="mt-0.5" style="color: var(--neutral-700);">{{ cfg.smtpHost }}</p>
            </div>
            <div>
              <span class="text-xs font-medium" style="color: var(--neutral-500);">Puerto</span>
              <p class="mt-0.5" style="color: var(--neutral-700);">{{ cfg.smtpPort }}</p>
            </div>
            <div>
              <span class="text-xs font-medium" style="color: var(--neutral-500);">Correo remitente</span>
              <p class="mt-0.5" style="color: var(--neutral-700);">{{ cfg.fromEmail }}</p>
            </div>
            <div>
              <span class="text-xs font-medium" style="color: var(--neutral-500);">Nombre remitente</span>
              <p class="mt-0.5" style="color: var(--neutral-700);">{{ cfg.fromName }}</p>
            </div>
            <div>
              <span class="text-xs font-medium" style="color: var(--neutral-500);">Estado</span>
              <p class="mt-0.5">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                      style="background: var(--brand-success-light); color: var(--brand-success); border: 1px solid var(--brand-success);">
                  <span class="w-1.5 h-1.5 rounded-full" style="background: var(--brand-success);"></span>
                  Activo
                </span>
              </p>
            </div>
          </div>
        </div>
        }
      </div>
    </div>
  `
})
export class EmailSettingsComponent implements OnInit {
  service = inject(EmailSettingsService);

  providers: ProviderInfo[] = FALLBACK_PROVIDERS;
  providersError = '';
  selectedFields: ProviderField[] = [];
  formProperties: Record<string, string> = {};
  form: EmailSettings = {
    provider: '', smtpHost: '', smtpPort: 587,
    smtpUsername: '', smtpPassword: '',
    fromEmail: '', fromName: '', active: false,
    properties: '{}'
  };
  saving = signal(false);
  testing = signal(false);
  saved = signal(false);
  testResult = signal('');
  testSuccess = signal(false);
  testEmail = '';
  hasConfig = signal(false);
  activeConfig = signal<EmailSettings | null>(null);

  ngOnInit(): void {
    this.service.getProviders().subscribe({
      next: ps => { this.providers = Object.values(ps); this.providersError = ''; },
      error: () => { this.providersError = 'No se pudieron cargar los proveedores'; }
    });
    this.refreshActiveConfig();
  }

  providerName(code: string): string {
    return this.providers.find(p => p.code === code)?.name || code;
  }

  refreshActiveConfig(): void {
    this.service.fetchActive().subscribe({
      next: s => {
        this.activeConfig.set(s);
        if (s) {
          this.hasConfig.set(true);
          this.form = { ...s, smtpPassword: '' };
          try { this.formProperties = JSON.parse(s.properties || '{}'); } catch { this.formProperties = {}; }
          const provider = this.providers.find(p => p.code === s.provider);
          this.selectedFields = provider?.fields || [];
        }
      }
    });
  }

  getFieldValue(key: string): any {
    if (DIRECT_FIELDS.has(key)) {
      return (this.form as any)[key] ?? '';
    }
    return this.formProperties[key] ?? '';
  }

  onFieldChange(key: string, value: any): void {
    if (DIRECT_FIELDS.has(key)) {
      if (key === 'smtpPort') {
        this.form.smtpPort = Number(value) || 587;
      } else {
        (this.form as any)[key] = value;
      }
    } else {
      this.formProperties[key] = value;
      if (key === 'region' && this.form.provider === 'AWS_SES') {
        this.form.smtpHost = value ? `email-smtp.${value}.amazonaws.com` : '';
      }
    }
  }

  onProviderChange(code: string): void {
    this.form.provider = code;
    const provider = this.providers.find(p => p.code === code);
    if (!provider) return;

    this.form.smtpHost = provider.host;
    this.form.smtpPort = provider.port;
    this.selectedFields = provider.fields;
    this.formProperties = {};

    for (const field of provider.fields) {
      if (field.defaultValue) {
        if (DIRECT_FIELDS.has(field.key)) {
          (this.form as any)[field.key] = field.type === 'number' ? Number(field.defaultValue) : field.defaultValue;
        } else {
          this.formProperties[field.key] = field.defaultValue;
        }
      }
    }

    if (provider.code === 'AWS_SES') {
      const region = this.formProperties['region'] || 'us-east-1';
      this.form.smtpHost = `email-smtp.${region}.amazonaws.com`;
    }
  }

  save(): void {
    this.saving.set(true);
    this.saved.set(false);
    this.form.properties = JSON.stringify(this.formProperties);

    const obs = this.form.id
      ? this.service.update(this.form.id, this.form)
      : this.service.create(this.form);

    obs.subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.set(true);
        this.hasConfig.set(true);
        this.refreshActiveConfig();
        setTimeout(() => this.saved.set(false), 4000);
      },
      error: (err) => {
        this.saving.set(false);
        this.testResult.set('Error al guardar: ' + (err.message || 'Error'));
        this.testSuccess.set(false);
      }
    });
  }

  sendTest(): void {
    if (!this.testEmail) return;
    this.testing.set(true);
    this.testResult.set('');

    this.service.test({
      provider: this.form.provider,
      smtpHost: this.form.smtpHost,
      smtpPort: this.form.smtpPort,
      smtpUsername: this.form.smtpUsername,
      smtpPassword: this.form.smtpPassword,
      fromEmail: this.form.fromEmail,
      fromName: this.form.fromName,
      to: this.testEmail
    }).subscribe({
      next: () => {
        this.testing.set(false);
        this.testSuccess.set(true);
        this.testResult.set('Correo de prueba enviado exitosamente');
        setTimeout(() => this.testResult.set(''), 6000);
      },
      error: (err) => {
        this.testing.set(false);
        this.testSuccess.set(false);
        this.testResult.set('Error: ' + (err.error?.message || err.message || 'Error al enviar'));
      }
    });
  }

  deleteConfig(): void {
    const id = this.form.id;
    if (!id) return;
    if (confirm('¿Eliminar esta configuración?')) {
      this.service.delete(id).subscribe({
        next: () => {
          this.hasConfig.set(false);
          this.activeConfig.set(null);
          this.form = { provider: '', smtpHost: '', smtpPort: 587, smtpUsername: '', smtpPassword: '', fromEmail: '', fromName: '', active: false, properties: '{}' };
          this.selectedFields = [];
          this.formProperties = {};
        }
      });
    }
  }
}
