import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../../../core/services/theme.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <header class="navbar-header">
      <div class="container navbar-container">
        <!-- Logo -->
        <a routerLink="/" class="logo" (click)="mobileMenuOpen = false">
          <div class="logo-icon"><i class="ri-pulse-line"></i></div>
          <span class="logo-text">Tech<span class="gradient-text">Pulse</span></span>
        </a>

        <!-- Search Bar -->
        <form (submit)="onSearch($event)" class="search-form">
          <i class="ri-search-line search-icon"></i>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            name="query"
            placeholder="Search articles, tags, topics..."
            class="navbar-search-input"
            aria-label="Search blog"
          />
        </form>

        <!-- Navigation Links -->
        <nav class="nav-links" [class.active]="mobileMenuOpen">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}" (click)="mobileMenuOpen = false">Home</a>
          <a routerLink="/search" routerLinkActive="active" (click)="mobileMenuOpen = false">Explore</a>
          <a routerLink="/contact" routerLinkActive="active" (click)="mobileMenuOpen = false">Contact</a>

          @if (authService.isAuthenticated()) {
            <a routerLink="/admin" routerLinkActive="active" class="admin-badge" (click)="mobileMenuOpen = false">
              <i class="ri-dashboard-line"></i> Admin CMS
            </a>
            <button (click)="logout()" class="btn-link">Logout</button>
          } @else {
            <a routerLink="/login" class="login-link" (click)="mobileMenuOpen = false"><i class="ri-user-3-line"></i> Admin Login</a>
          }
        </nav>

        <!-- Actions: Theme Toggle & Mobile Menu -->
        <div class="nav-actions">
          <button (click)="themeService.toggleTheme()" class="theme-toggle-btn" title="Toggle Theme" aria-label="Toggle dark/light theme">
            @if (themeService.currentTheme() === 'dark') {
              <i class="ri-sun-line"></i>
            } @else {
              <i class="ri-moon-line"></i>
            }
          </button>

          <button (click)="mobileMenuOpen = !mobileMenuOpen" class="mobile-menu-btn" aria-label="Toggle menu">
            <i [class]="mobileMenuOpen ? 'ri-close-line' : 'ri-menu-line'"></i>
          </button>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .navbar-header {
      position: sticky;
      top: 0;
      z-index: 999;
      background: var(--bg-card);
      backdrop-filter: blur(20px);
      border-bottom: 1px solid var(--border-color);
    }
    .navbar-container {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 72px;
      gap: 1.5rem;
    }
    .logo { display: flex; align-items: center; gap: 0.6rem; font-family: 'Outfit', sans-serif; font-weight: 800; font-size: 1.5rem; }
    .logo-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: var(--accent-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 1.2rem;
    }
    .search-form { position: relative; flex: 1; max-width: 380px; }
    .search-icon { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
    .navbar-search-input {
      width: 100%;
      padding: 0.6rem 1rem 0.6rem 2.6rem;
      border-radius: var(--radius-full);
      background: var(--bg-input);
      border: 1px solid var(--border-color);
      color: var(--text-primary);
      font-size: 0.88rem;
    }
    .navbar-search-input:focus { outline: none; border-color: var(--accent-primary); }
    .nav-links { display: flex; align-items: center; gap: 1.75rem; font-weight: 500; font-size: 0.95rem; }
    .nav-links a { color: var(--text-secondary); transition: color 0.2s; }
    .nav-links a:hover, .nav-links a.active { color: var(--accent-primary); }
    .admin-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.35rem 0.8rem;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.3);
      border-radius: var(--radius-full);
      color: var(--accent-primary) !important;
    }
    .btn-link { background: none; border: none; color: var(--text-secondary); cursor: pointer; font-weight: 500; }
    .btn-link:hover { color: var(--accent-primary); }
    .nav-actions { display: flex; align-items: center; gap: 0.75rem; }
    .theme-toggle-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid var(--border-color);
      background: var(--bg-input);
      color: var(--text-primary);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
    }
    .mobile-menu-btn {
      display: none;
      width: 40px;
      height: 40px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-color);
      background: var(--bg-input);
      color: var(--text-primary);
      font-size: 1.4rem;
      cursor: pointer;
    }
    @media (max-width: 868px) {
      .search-form { display: none; }
      .mobile-menu-btn { display: flex; align-items: center; justify-content: center; }
      .nav-links {
        display: none;
        position: absolute;
        top: 72px;
        left: 0;
        right: 0;
        background: var(--bg-secondary);
        flex-direction: column;
        padding: 1.5rem;
        border-bottom: 1px solid var(--border-color);
      }
      .nav-links.active { display: flex; }
    }
  `]
})
export class NavbarComponent {
  themeService = inject(ThemeService);
  authService = inject(AuthService);
  private router = inject(Router);

  searchQuery = '';
  mobileMenuOpen = false;

  onSearch(event: Event): void {
    event.preventDefault();
    if (this.searchQuery.trim()) {
      this.mobileMenuOpen = false;
      this.router.navigate(['/search'], { queryParams: { q: this.searchQuery.trim() } });
    }
  }

  logout(): void {
    this.mobileMenuOpen = false;
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
