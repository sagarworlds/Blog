import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="login-wrapper">
      <div class="login-card glass-card">
        <div class="login-header">
          <div class="logo-icon"><i class="ri-lock-password-line"></i></div>
          <h2>CMS Admin Portal</h2>
          <p>Sign in to manage blog posts, categories, comments, and messages.</p>
        </div>

        @if (!isProduction) {
          <div class="demo-tip">
            <i class="ri-information-fill"></i>
            <div>
              <strong>Development Mode:</strong>
              <div>Configure admin credentials via User Secrets or <code>AdminSeed__Email</code> / <code>AdminSeed__Password</code>.</div>
            </div>
          </div>
        }

        @if (errorMessage) {
          <div class="alert alert-error">
            <i class="ri-error-warning-fill"></i> {{ errorMessage }}
          </div>
        }

        <form (submit)="onLogin($event)">
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input
              type="email"
              [(ngModel)]="email"
              name="email"
              autocomplete="username"
              required
              placeholder="you@example.com"
              class="form-input"
            />
          </div>

          <div class="form-group">
            <label class="form-label">Password</label>
            <input
              type="password"
              [(ngModel)]="password"
              name="password"
              autocomplete="current-password"
              required
              placeholder="••••••••"
              class="form-input"
            />
          </div>

          <div class="forgot-link-row">
            <a routerLink="/forgot-password" class="forgot-link">Forgot password?</a>
          </div>

          <button type="submit" [disabled]="loading" class="btn btn-primary" style="width:100%; padding:0.9rem;">
            <i class="ri-login-box-line"></i> {{ loading ? 'Authenticating...' : 'Sign In to Dashboard' }}
          </button>
        </form>

        <div class="login-footer">
          <a routerLink="/"><i class="ri-arrow-left-line"></i> Return to Public Site</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 80vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem 1rem;
    }
    .login-card { width: 100%; max-width: 440px; padding: 2.5rem; }
    .login-header { text-align: center; margin-bottom: 1.75rem; }
    .logo-icon {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      background: var(--accent-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 1.6rem;
      margin: 0 auto 1rem;
    }
    .login-header h2 { font-size: 1.6rem; margin-bottom: 0.5rem; }
    .login-header p { color: var(--text-secondary); font-size: 0.9rem; }

    .demo-tip {
      background: rgba(99, 102, 241, 0.12);
      border: 1px solid rgba(99, 102, 241, 0.3);
      padding: 0.85rem 1rem;
      border-radius: var(--radius-sm);
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      font-size: 0.83rem;
      color: var(--text-primary);
      margin-bottom: 1.5rem;
      line-height: 1.5;
    }
    .demo-tip i { font-size: 1.2rem; color: var(--accent-primary); margin-top: 0.1rem; }
    .demo-tip code { background: var(--bg-input); padding: 0.1rem 0.3rem; border-radius: 4px; color: #38bdf8; }

    .alert-error {
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171;
      padding: 0.85rem;
      border-radius: var(--radius-sm);
      margin-bottom: 1.25rem;
      font-size: 0.88rem;
    }

    .login-footer {
      text-align: center;
      margin-top: 1.75rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--border-color);
      font-size: 0.9rem;
    }
    .login-footer a { color: var(--text-secondary); }
    .login-footer a:hover { color: var(--accent-primary); }
    .forgot-link-row { text-align: right; margin: -0.5rem 0 1.25rem; }
    .forgot-link { font-size: 0.85rem; color: var(--accent-primary); }
    .forgot-link:hover { text-decoration: underline; }
  `]
})
export class LoginComponent implements OnInit {
  private authService = inject(AuthService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly isProduction = environment.production;

  email = '';
  password = '';
  loading = false;
  errorMessage = '';
  returnUrl = '/admin';

  ngOnInit(): void {
    this.seoService.removeJsonLd();
    this.seoService.setMetaTags('Admin Login', 'Secure CMS Portal Login', undefined, '/login', 'website');
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/admin';

    if (this.authService.isAuthenticated()) {
      this.router.navigateByUrl(this.returnUrl);
    }
  }

  onLogin(event: Event): void {
    event.preventDefault();
    if (!this.email.trim() || !this.password) {
      this.errorMessage = 'Please enter both email and password.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.authService.login({ email: this.email.trim(), password: this.password }).subscribe({
      next: () => {
        this.loading = false;
        this.toastService.success('Signed in successfully.');
        const defaultTarget = this.authService.isEditorOrAdmin() ? '/admin/dashboard' : '/admin/posts';
        const target = this.returnUrl && this.returnUrl !== '/admin' ? this.returnUrl : defaultTarget;
        this.router.navigateByUrl(target);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Invalid login credentials.';
      }
    });
  }
}
