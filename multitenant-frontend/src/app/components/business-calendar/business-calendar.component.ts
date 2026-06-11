import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SlaService, BusinessCalendar, WorkingHours, Holiday } from '../../services/sla.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ToastComponent } from '../toast/toast.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';

interface DayEntry {
  label: string;
  value: string;
  active: boolean;
  start: string;
  end: string;
}

interface CountryInfo {
  code: string;
  name: string;
}

@Component({
  selector: 'app-business-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastComponent, ConfirmDialogComponent],
  template: `
    <div class="min-h-screen p-6" style="background:var(--neutral-50);">
      <div class="max-w-6xl mx-auto">
        <div class="flex items-center justify-between mb-6">
          <h1 class="text-2xl font-bold" style="color:var(--neutral-700);">Calendario Laboral</h1>
          <button (click)="confirmSave()"
                  class="text-sm font-semibold px-5 py-2.5 text-white rounded-lg transition-all hover:opacity-90"
                  style="background:var(--brand-primary);border-radius:var(--radius-md);">
            Guardar cambios
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">

          <!-- Working Hours -->
          <div class="bg-white shadow-sm overflow-hidden" style="border-radius:var(--radius-lg);">
            <div style="background:var(--brand-primary-light);padding:14px 20px;">
              <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">Horario laboral</h3>
            </div>
            <div class="p-5">
              @for (day of weekDays; track day.value) {
              <div class="flex items-center gap-3 py-2.5 border-b" style="border-color:var(--neutral-100);">
                <label class="w-28 text-sm font-medium" style="color:var(--neutral-600);">{{ day.label }}</label>
                <input type="checkbox" [(ngModel)]="day.active" [ngModelOptions]="{standalone: true}"
                       class="rounded" style="accent-color:var(--brand-primary);">
                <input type="time" [(ngModel)]="day.start" [disabled]="!day.active" [ngModelOptions]="{standalone: true}"
                       class="flex-1 px-2 py-1.5 border rounded text-sm disabled:opacity-30" style="border-color:var(--neutral-200);border-radius:var(--radius-md);">
                <span class="text-sm" style="color:var(--neutral-600);">a</span>
                <input type="time" [(ngModel)]="day.end" [disabled]="!day.active" [ngModelOptions]="{standalone: true}"
                       class="flex-1 px-2 py-1.5 border rounded text-sm disabled:opacity-30" style="border-color:var(--neutral-200);border-radius:var(--radius-md);">
              </div>
              }
            </div>
          </div>

          <!-- Holidays (solo super admin) -->
          @if (auth.isSuperAdmin()) {
          <div class="bg-white shadow-sm overflow-hidden" style="border-radius:var(--radius-lg);">
            <div style="background:var(--brand-primary-light);padding:14px 20px;" class="flex items-center justify-between">
              <h3 class="text-sm font-semibold" style="color:var(--brand-primary);">D&iacute;as festivos por pa&iacute;s</h3>
            </div>

            <div class="px-5 pt-4 flex flex-wrap gap-2">
              @for (c of countries; track c.code) {
              <button (click)="selectedCountry = c.code"
                      [style]="selectedCountry === c.code ? 'background:var(--brand-primary);color:white;border-color:var(--brand-primary);' : 'background:white;color:var(--neutral-600);border-color:var(--neutral-300);'"
                      class="text-xs font-medium px-3 py-1.5 rounded-full border transition-all">
                {{ c.name }}
              </button>
              }
            </div>

            <div class="p-5">
              <div class="flex items-center justify-between mb-3">
                <span class="text-sm font-semibold" style="color:var(--neutral-600);">
                  {{ countryName(selectedCountry) }}
                </span>
                <button (click)="addHoliday()"
                        class="text-xs font-semibold px-3 py-1.5 text-white rounded-lg transition-all hover:opacity-90"
                        style="background:var(--brand-primary);border-radius:var(--radius-md);">+ A&ntilde;adir festivo</button>
              </div>

              @for (h of holidaysFor(selectedCountry); track h; let i = $index) {
              <div class="flex items-center gap-3 py-2.5 border-b" style="border-color:var(--neutral-100);">
                <input type="date" [(ngModel)]="h.date" [ngModelOptions]="{standalone: true}"
                       class="flex-1 px-2 py-1.5 border rounded text-sm" style="border-color:var(--neutral-200);border-radius:var(--radius-md);">
                <input type="text" [(ngModel)]="h.description" placeholder="Motivo" [ngModelOptions]="{standalone: true}"
                       class="flex-1 px-2 py-1.5 border rounded text-sm" style="border-color:var(--neutral-200);border-radius:var(--radius-md);">
                <button (click)="removeHoliday(i)" class="text-xs text-red-500 hover:text-red-700">&times;</button>
              </div>
              } @empty {
              <p class="text-sm py-6 text-center" style="color:var(--neutral-400);">
                No hay festivos registrados para {{ countryName(selectedCountry) }}
              </p>
              }
            </div>
          </div>
          }
        </div>
      </div>
    </div>

    <app-toast/>
    <app-confirm-dialog/>
  `
})
export class BusinessCalendarComponent implements OnInit {
  service = inject(SlaService);
  auth = inject(AuthService);
  private toastSvc = inject(ToastService);
  private confirmDialog = viewChild(ConfirmDialogComponent);

  countries: CountryInfo[] = [
    { code: 'MX', name: 'Mexico' },
    { code: 'CO', name: 'Colombia' },
    { code: 'AR', name: 'Argentina' },
    { code: 'CL', name: 'Chile' },
    { code: 'PE', name: 'Peru' },
    { code: 'BR', name: 'Brasil' },
    { code: 'EC', name: 'Ecuador' },
    { code: 'UY', name: 'Uruguay' },
    { code: 'PY', name: 'Paraguay' },
    { code: 'BO', name: 'Bolivia' },
    { code: 'VE', name: 'Venezuela' },
    { code: 'CR', name: 'Costa Rica' },
    { code: 'PA', name: 'Panama' },
    { code: 'GT', name: 'Guatemala' },
    { code: 'SV', name: 'El Salvador' },
    { code: 'HN', name: 'Honduras' },
    { code: 'NI', name: 'Nicaragua' },
    { code: 'DO', name: 'Republica Dominicana' },
  ];

  selectedCountry = 'MX';

  holidaysByCountry: Record<string, { date: string; description: string }[]> = {};

  weekDays: DayEntry[] = [
    { label: 'Lunes', value: 'MONDAY', active: true, start: '08:00', end: '18:00' },
    { label: 'Martes', value: 'TUESDAY', active: true, start: '08:00', end: '18:00' },
    { label: 'Miercoles', value: 'WEDNESDAY', active: true, start: '08:00', end: '18:00' },
    { label: 'Jueves', value: 'THURSDAY', active: true, start: '08:00', end: '18:00' },
    { label: 'Viernes', value: 'FRIDAY', active: true, start: '08:00', end: '18:00' },
    { label: 'Sabado', value: 'SATURDAY', active: false, start: '09:00', end: '13:00' },
    { label: 'Domingo', value: 'SUNDAY', active: false, start: '09:00', end: '13:00' }
  ];

  private savedWeekDays: string = '';
  private savedHolidays: string = '';

  ngOnInit(): void {
    this.service.fetchCalendar().subscribe({
      next: c => this.applyCalendar(c),
      error: () => this.toastSvc.show('Error al cargar el calendario', 'error')
    });
  }

  private applyCalendar(c: BusinessCalendar): void {
    for (const day of this.weekDays) {
      const h = c.hours.find(h => h.dayOfWeek === day.value);
      if (h) {
        day.active = c.workingDays.includes(day.value);
        day.start = h.start.substring(0, 5);
        day.end = h.end.substring(0, 5);
      } else {
        day.active = false;
      }
    }

    this.holidaysByCountry = {};
    for (const h of c.holidays) {
      const country = h.country || 'MX';
      if (!this.holidaysByCountry[country]) {
        this.holidaysByCountry[country] = [];
      }
      this.holidaysByCountry[country].push({ date: h.date, description: h.description });
    }
    this.ensureCountry('MX');

    this.snapshotSaved();
  }

  private snapshotSaved(): void {
    this.savedWeekDays = JSON.stringify(this.weekDays);
    this.savedHolidays = JSON.stringify(this.holidaysByCountry);
  }

  private hasChanges(): boolean {
    return this.savedWeekDays !== JSON.stringify(this.weekDays)
        || this.savedHolidays !== JSON.stringify(this.holidaysByCountry);
  }

  async confirmSave(): Promise<void> {
    if (!this.hasChanges()) {
      this.toastSvc.show('No hay cambios para guardar', 'info');
      return;
    }

    const confirmed = await this.confirmDialog()!.show({
      title: 'Guardar calendario',
      message: '¿Guardar los cambios realizados en el calendario laboral?',
      confirmText: 'Guardar',
      cancelText: 'Cancelar'
    });
    if (!confirmed) return;

    this.save();
  }

  private save(): void {
    const activeDays = this.weekDays.filter(d => d.active).map(d => d.value);
    const hours: WorkingHours[] = this.weekDays
      .filter(d => d.active)
      .map(d => ({ dayOfWeek: d.value, start: d.start, end: d.end }));

    const holidays: Holiday[] = [];
    for (const [country, list] of Object.entries(this.holidaysByCountry)) {
      for (const h of list) {
        if (h.date) {
          holidays.push({ date: h.date, description: h.description, country });
        }
      }
    }

    const payload: BusinessCalendar = {
      tenantId: this.auth.userTenant() || '',
      workingDays: activeDays,
      hours,
      holidays
    };

    this.service.saveCalendar(payload).subscribe({
      next: () => {
        this.snapshotSaved();
        this.toastSvc.show('Calendario guardado exitosamente', 'success');
      },
      error: err => {
        this.toastSvc.show(err.error?.message || 'Error al guardar el calendario', 'error');
      }
    });
  }

  countryName(code: string): string {
    return this.countries.find(c => c.code === code)?.name || code;
  }

  holidaysFor(code: string): { date: string; description: string }[] {
    this.ensureCountry(code);
    return this.holidaysByCountry[code];
  }

  private ensureCountry(code: string): void {
    if (!this.holidaysByCountry[code]) {
      this.holidaysByCountry[code] = [];
    }
  }

  addHoliday(): void {
    this.holidaysByCountry[this.selectedCountry].push({ date: '', description: '' });
  }

  removeHoliday(index: number): void {
    this.holidaysByCountry[this.selectedCountry].splice(index, 1);
  }
}
