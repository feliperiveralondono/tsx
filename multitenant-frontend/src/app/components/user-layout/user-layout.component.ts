import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';

@Component({
  selector: 'app-user-layout',
  standalone: true,
  imports: [RouterModule, SidebarComponent],
  template: `
    <div class="flex h-screen" style="background:var(--surface-page);">
      <app-sidebar/>
      <main class="flex-1 overflow-auto">
        <router-outlet/>
      </main>
    </div>
  `
})
export class UserLayoutComponent {}
