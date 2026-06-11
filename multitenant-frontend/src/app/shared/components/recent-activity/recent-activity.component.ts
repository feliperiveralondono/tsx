import { Component, input } from '@angular/core';
import { TimelineModule } from 'primeng/timeline';
import { AvatarModule } from 'primeng/avatar';
import { DatePipe } from '@angular/common';

export interface ActivityItem {
  id: string;
  user: string;
  action: string;
  target: string;
  timestamp: string;
}

@Component({
  selector: 'app-recent-activity',
  standalone: true,
  imports: [TimelineModule, AvatarModule, DatePipe],
  template: `
    <p-timeline [value]="activities()">
      <ng-template pTemplate="content" let-event>
        <div class="activity-item">
          <p-avatar [label]="event.user[0]" size="normal" styleClass="mr-2" />
          <span class="activity-text">
            <strong>{{ event.user }}</strong> {{ event.action }}
            <span class="activity-target">{{ event.target }}</span>
          </span>
          <span class="activity-time">{{ event.timestamp | date:'short' }}</span>
        </div>
      </ng-template>
    </p-timeline>
  `,
  styles: [`
    .activity-item { display: flex; align-items: center; gap: 0.5rem; font-size: 0.8125rem; }
    .activity-text { flex: 1; color: #565557; }
    .activity-target { color: #8454D1; font-weight: 500; }
    .activity-time { color: #B0B0B0; font-size: 0.75rem; white-space: nowrap; }
  `]
})
export class RecentActivityComponent {
  readonly activities = input.required<ActivityItem[]>();
}
