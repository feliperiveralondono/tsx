import { Component, HostListener, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { ToastComponent } from '../toast/toast.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterModule, SidebarComponent, ToastComponent],
  template: `
    <div class="layout">
      @if (isMobile() && sidebarOpen()) {
        <div class="backdrop" (click)="closeSidebar()"></div>
      }

      <app-sidebar [open]="sidebarOpen()"/>

      <div class="main-area">
        <header class="topbar">
          <button class="hamburger" (click)="toggleSidebar()" aria-label="Toggle sidebar">
            <div class="hamburger-inner" [class.open]="sidebarOpen()">
              <span></span><span></span><span></span>
            </div>
          </button>
        </header>

        <main class="content">
          <router-outlet/>
        </main>
      </div>
    </div>
    <app-toast/>
  `,
  styles: [`
    .layout {
      display: flex;
      height: 100vh;
      overflow: hidden;
    }
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 30;
      background: rgba(0,0,0,0.35);
      backdrop-filter: blur(2px);
      -webkit-backdrop-filter: blur(2px);
    }
    .main-area {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .topbar {
      display: none;
      height: 48px;
      flex-shrink: 0;
      align-items: center;
      padding: 0 16px;
      border-bottom: 1px solid var(--surface-card-border);
      background: var(--surface-card);
    }
    .hamburger {
      width: 36px;
      height: 36px;
      border: none;
      background: none;
      cursor: pointer;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s;
    }
    .hamburger:hover {
      background: var(--sidebar-hover);
    }
    .hamburger-inner {
      width: 20px;
      height: 16px;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .hamburger-inner span {
      display: block;
      height: 2px;
      width: 100%;
      background: var(--neutral-600);
      border-radius: 2px;
      transition: all 0.25s ease;
      transform-origin: center;
    }
    .hamburger-inner.open span:nth-child(1) {
      transform: translateY(7px) rotate(45deg);
    }
    .hamburger-inner.open span:nth-child(2) {
      opacity: 0;
      transform: scaleX(0);
    }
    .hamburger-inner.open span:nth-child(3) {
      transform: translateY(-7px) rotate(-45deg);
    }
    .content {
      flex: 1;
      overflow: auto;
    }
    @media (max-width: 768px) {
      .topbar {
        display: flex;
      }
    }
  `]
})
export class AdminLayoutComponent {
  readonly sidebarOpen = signal(true);
  readonly isMobile = signal(false);

  constructor() {
    this.isMobile.set(window.innerWidth < 768);
    if (window.innerWidth < 768) {
      this.sidebarOpen.set(false);
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    const mobile = window.innerWidth < 768;
    this.isMobile.set(mobile);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update(v => !v);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }
}
