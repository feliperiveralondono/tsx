import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmClass?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (visible()) {
    <div class="fixed inset-0 flex items-center justify-center z-[9998]" style="background: var(--surface-overlay);">
      <div class="rounded-xl p-6 w-full max-w-sm mx-4 shadow-2xl" style="background:var(--surface-card);border:1px solid var(--surface-card-border);">
        <h3 class="text-lg font-semibold mb-2" style="color:var(--neutral-700);">{{ options().title }}</h3>
        <p class="text-sm mb-6" style="color:var(--neutral-500);">{{ options().message }}</p>
        <div class="flex justify-end gap-3">
          <button (click)="cancel()"
                  class="px-4 py-2 text-sm font-medium rounded-lg transition-all"
                  style="background:var(--surface-card-border);color:var(--neutral-500);">
            {{ options().cancelText || 'Cancelar' }}
          </button>
          <button (click)="confirm()"
                  [class]="'px-4 py-2 text-sm font-semibold rounded-lg text-white transition-all hover:opacity-90 ' + (options().confirmClass || '')"
                  [style.background]="options().confirmClass ? undefined : 'var(--brand-primary)'">
            {{ options().confirmText || 'Confirmar' }}
          </button>
        </div>
      </div>
    </div>
    }
  `
})
export class ConfirmDialogComponent {
  visible = signal(false);
  options = signal<ConfirmDialogOptions>({ title: '', message: '' });
  private resolve: ((result: boolean) => void) | null = null;

  show(opts: ConfirmDialogOptions): Promise<boolean> {
    this.options.set(opts);
    this.visible.set(true);
    return new Promise(resolve => {
      this.resolve = resolve;
    });
  }

  confirm(): void {
    this.visible.set(false);
    this.resolve?.(true);
  }

  cancel(): void {
    this.visible.set(false);
    this.resolve?.(false);
  }
}
