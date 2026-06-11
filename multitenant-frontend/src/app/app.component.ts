import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { DevRoleSwitcherComponent } from './shared/components/dev-role-switcher/dev-role-switcher.component';
import { PlatformService } from './services/platform.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterModule, DevRoleSwitcherComponent],
  template: '<router-outlet/><app-dev-role-switcher/>'
})
export class AppComponent implements OnInit {
  private platform = inject(PlatformService);

  ngOnInit(): void {
    this.platform.loadConfig().subscribe({
      next: cfg => this.updateFavicon(cfg.iconUrl),
      error: () => {}
    });
  }

  private updateFavicon(iconUrl: string): void {
    let link: HTMLLinkElement | null = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/png';
      document.head.appendChild(link);
    }
    link.href = iconUrl;
  }
}
