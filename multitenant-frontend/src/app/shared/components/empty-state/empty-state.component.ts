import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="flex flex-col items-center justify-center p-12 text-center gap-3">
      <i [class]="'pi ' + icon()" style="font-size: 3rem; color: #D0D0D0;"></i>
      <h3 class="text-base font-semibold m-0" style="color:var(--neutral-600);">{{ title() }}</h3>
      <p class="text-sm m-0" style="color:var(--neutral-400);max-width:360px;">{{ description() }}</p>
      @if (actionLabel(); as label) {
        <button (click)="onAction.emit()"
          class="px-4 py-2 text-sm font-semibold rounded-lg transition-all hover:opacity-90"
          style="background:var(--brand-primary);color:white;border:none;cursor:pointer;">
          {{ label }}
        </button>
      }
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input('pi-inbox');
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly actionLabel = input<string | null>(null);
  readonly onAction = output<void>();
}
