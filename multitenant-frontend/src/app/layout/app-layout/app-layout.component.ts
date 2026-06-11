import { Component, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { AppHeaderComponent } from '../app-header/app-header.component';

@Component({
  selector: 'app-app-layout',
  standalone: true,
  imports: [RouterModule, SidebarComponent, AppHeaderComponent],
  template: `
    <div class="layout">
      <app-sidebar [collapsed]="isSidebarCollapsed()" />
      <div class="layout-main">
        <app-app-header
          [isSidebarCollapsed]="isSidebarCollapsed()"
          (toggleSidebar)="isSidebarCollapsed.update(v => !v)"
        />
        <div class="layout-content">
          <router-outlet />
        </div>
      </div>
    </div>
  `,
  styles: [`
    .layout { display: flex; height: 100vh; }
    .layout-main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    .layout-content { flex: 1; overflow-y: auto; background: #f5f5f7; }
  `]
})
export class AppLayoutComponent {
  readonly isSidebarCollapsed = signal(false);
}
