import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 max-w-sm">
      @for (t of toastSvc.toasts(); track t.id) {
      <div class="flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm font-medium transition-all animate-slide-up" [style]="bgStyle(t.type)">
        <span class="mt-0.5">{{ icon(t.type) }}</span>
        <span class="flex-1" style="color:inherit;">{{ t.message }}</span>
        <button (click)="toastSvc.dismiss(t.id)" class="ml-2 text-current opacity-50 hover:opacity-100 leading-none text-lg">&times;</button>
      </div>
      }
    </div>
    <style>
      @keyframes slideUp {
        from { opacity: 0; transform: translateY(1rem); }
        to { opacity: 1; transform: translateY(0); }
      }
      .animate-slide-up { animation: slideUp 0.3s ease-out; }
    </style>
  `
})
export class ToastComponent {
  toastSvc = inject(ToastService);

  bgStyle(type: string): Record<string, string> {
    switch (type) {
      case 'success': return { background: 'var(--brand-success)', color: 'white', borderColor: 'var(--brand-success)' };
      case 'error': return { background: 'var(--brand-error)', color: 'white', borderColor: 'var(--brand-error)' };
      default: return { background: 'var(--brand-primary)', color: 'white', borderColor: 'var(--brand-primary)' };
    }
  }

  icon(type: string): string {
    switch (type) {
      case 'success': return '\u2713';
      case 'error': return '\u2717';
      default: return '\u2139';
    }
  }
}
