import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="admin-container">
      <!-- Admin Sidebar Navigation -->
      <aside class="admin-sidebar glass-card">
        <div class="sidebar-header">
          <div class="logo-icon"><i class="ri-pulse-line"></i></div>
          <span class="logo-text">CMS <span class="gradient-text">Studio</span></span>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/admin/dashboard" routerLinkActive="active" title="Overview">
            <i class="ri-dashboard-3-line"></i> <span>Overview</span>
          </a>
          <a routerLink="/admin/posts" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}" title="All Articles">
            <i class="ri-article-line"></i> <span>All Articles</span>
          </a>
          <a routerLink="/admin/posts/new" routerLinkActive="active" class="highlight-link" title="Create Article">
            <i class="ri-add-circle-line"></i> <span>Create Article</span>
          </a>
          <a routerLink="/admin/categories" routerLinkActive="active" title="Categories">
            <i class="ri-folders-line"></i> <span>Categories</span>
          </a>
          <a routerLink="/admin/comments" routerLinkActive="active" title="Comments">
            <i class="ri-chat-check-line"></i> <span>Comments</span>
          </a>
          <a routerLink="/admin/messages" routerLinkActive="active" title="Contact Messages">
            <i class="ri-mail-unread-line"></i> <span>Messages</span>
          </a>
          <a routerLink="/admin/newsletter" routerLinkActive="active" title="Newsletter">
            <i class="ri-newspaper-line"></i> <span>Newsletter</span>
          </a>
          <a routerLink="/admin/profile" routerLinkActive="active" title="Profile & Security">
            <i class="ri-user-settings-line"></i> <span>Profile</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <a routerLink="/" class="btn btn-secondary btn-sm w-100" style="width: 100%; margin-bottom: 0.75rem;" title="Public Site">
            <i class="ri-external-link-line"></i> <span>Public Site</span>
          </a>
          <button (click)="logout()" class="btn btn-secondary btn-sm w-100" style="width: 100%;" title="Logout">
            <i class="ri-logout-box-r-line"></i> <span>Logout</span>
          </button>
        </div>
      </aside>

      <!-- Main Content Container -->
      <main class="admin-main">
        <!-- Top Bar -->
        <header class="admin-topbar glass-card">
          <div class="topbar-title">
            <i class="ri-shield-user-line"></i> Administrator Control Panel
          </div>

          <div class="topbar-user">
            <button (click)="themeService.toggleTheme()" class="theme-toggle-btn" aria-label="Toggle theme">
              @if (themeService.currentTheme() === 'dark') { <i class="ri-sun-line"></i> } @else { <i class="ri-moon-line"></i> }
            </button>
            <a routerLink="/admin/profile" class="user-badge">
              <span class="user-name">{{ authService.currentUser()?.fullName || authService.currentUser()?.username }}</span>
              <span class="badge badge-primary">Admin</span>
            </a>
          </div>
        </header>

        <!-- Router Outlet for Child Admin Components -->
        <div class="admin-page-content">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .admin-container { display: flex; min-height: 100vh; background: var(--bg-primary); }
    .admin-sidebar {
      width: 260px;
      padding: 1.75rem 1.25rem;
      display: flex;
      flex-direction: column;
      border-right: 1px solid var(--border-color);
      border-radius: 0;
      position: fixed;
      top: 0;
      bottom: 0;
      left: 0;
      z-index: 100;
      overflow-y: auto;
    }
    .sidebar-header {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-family: 'Outfit', sans-serif;
      font-weight: 800;
      font-size: 1.3rem;
      margin-bottom: 2rem;
    }
    .logo-icon {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: var(--accent-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      flex-shrink: 0;
    }
    .sidebar-nav { display: flex; flex-direction: column; gap: 0.35rem; flex: 1; }
    .sidebar-nav a {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.7rem 0.95rem;
      border-radius: var(--radius-sm);
      color: var(--text-secondary);
      font-weight: 500;
      font-size: 0.93rem;
      transition: all 0.2s;
    }
    .sidebar-nav a:hover, .sidebar-nav a.active {
      background: rgba(99, 102, 241, 0.15);
      color: var(--accent-primary);
    }
    .highlight-link { color: var(--accent-primary) !important; font-weight: 600 !important; }
    .sidebar-footer { border-top: 1px solid var(--border-color); padding-top: 1.25rem; margin-top: 1rem; }
    .admin-main { flex: 1; margin-left: 260px; padding: 2rem; display: flex; flex-direction: column; min-width: 0; }
    .admin-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem 1.5rem;
      margin-bottom: 2rem;
    }
    .topbar-title {
      font-family: 'Outfit', sans-serif;
      font-weight: 700;
      font-size: 1.1rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: var(--text-primary);
    }
    .topbar-user { display: flex; align-items: center; gap: 1.25rem; }
    .theme-toggle-btn {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid var(--border-color);
      background: var(--bg-input);
      color: var(--text-primary);
      cursor: pointer;
    }
    .user-badge { display: flex; align-items: center; gap: 0.5rem; }
    .user-name { font-weight: 600; font-size: 0.9rem; }
    @media (max-width: 850px) {
      .admin-sidebar { width: 70px; padding: 1rem 0.5rem; }
      .logo-text, .sidebar-nav span, .sidebar-footer span { display: none; }
      .sidebar-header, .sidebar-nav a { justify-content: center; }
      .admin-main { margin-left: 70px; padding: 1rem; }
    }
  `]
})
export class AdminLayoutComponent {
  authService = inject(AuthService);
  themeService = inject(ThemeService);
  private router = inject(Router);

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
