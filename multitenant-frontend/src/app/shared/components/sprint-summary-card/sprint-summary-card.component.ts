import { Component, input, computed } from '@angular/core';
import { CardModule } from 'primeng/card';
import { ProgressBarModule } from 'primeng/progressbar';
import { BadgeModule } from 'primeng/badge';
import { ButtonModule } from 'primeng/button';
import { RouterLink } from '@angular/router';
import type { Sprint } from '../../../core/types/domain.types';
import { MOCK_TASKS } from '../../../core/mocks/mock-data';

@Component({
  selector: 'app-sprint-summary-card',
  standalone: true,
  imports: [CardModule, ProgressBarModule, BadgeModule, ButtonModule, RouterLink],
  template: `
    <p-card>
      <div class="summary-card">
        <div class="summary-header">
          <span class="summary-name">{{ sprint().name }}</span>
          @if (sprint().goal) {
            <p class="summary-goal">{{ sprint().goal }}</p>
          }
        </div>

        <p-progressBar [value]="progressPct()" />

        <div class="summary-footer">
          @if (daysRemaining(); as days) {
            <p-badge [value]="days + ' días restantes'" severity="warn" />
          }
          <button
            pButton
            label="Ir al Tablero"
            size="small"
            [routerLink]="['/admin/scrum/projects', sprint().projectId, 'board']"
          ></button>
        </div>
      </div>
    </p-card>
  `,
  styles: [`
    .summary-card { display: flex; flex-direction: column; gap: 0.75rem; }
    .summary-header { display: flex; flex-direction: column; gap: 0.25rem; }
    .summary-name { font-size: 1rem; font-weight: 600; color: #1a1a2e; }
    .summary-goal { font-size: 0.8125rem; color: #8B8799; font-style: italic; margin: 0; }
    .summary-footer { display: flex; align-items: center; justify-content: space-between; }
  `]
})
export class SprintSummaryCardComponent {
  readonly sprint = input.required<Sprint>();

  readonly daysRemaining = computed(() => {
    const s = this.sprint();
    if (s.status !== 'ACTIVE' || !s.endDate) return null;
    const end = new Date(s.endDate);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  });

  readonly progressPct = computed(() => {
    const tasks = MOCK_TASKS.filter(t => t.sprintId === this.sprint().id);
    if (tasks.length === 0) return 0;
    const done = tasks.filter(t => t.status === 'DONE' || t.status === 'CANCELLED').length;
    return Math.round((done / tasks.length) * 100);
  });
}
