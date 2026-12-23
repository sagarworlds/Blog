import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card glass-card">
        <div class="auth-header">
          <div class="logo-icon"><i class="ri-lock-unlock-line"></i></div>
          <h2>Reset Password</h2>
          <p>Choose a strong new password (minimum 8 characters).</p>
        </div>

        @if (errorMessage) {
          <div class="alert alert-error"><i class="ri-error-warning-fill"></i> {{ errorMessage }}</div>
        }

        <form (submit)="onSubmit($event)">
          <div class="form-group">
            <label class="form-label">New Password</label>
            <input type="password" [(ngModel)]="newPassword" name="newPassword" required minlength="8" autocomplete="new-password" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Confirm Password</label>
            <input type="password" [(ngModel)]="confirmPassword" name="confirmPassword" required minlength="8" autocomplete="new-password" class="form-input" />
          </div>

          <button type="submit" [disabled]="loading || !token" class="btn btn-primary" style="width:100%; padding:0.9rem;">
            {{ loading ? 'Resetting...' : 'Reset Password' }}
          </button>
        </form>

        <div class="auth-footer">
          <a routerLink="/login"><i class="ri-arrow-left-line"></i> Back to Sign In</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrapper { min-height: 75vh; display: flex; align-items: center; justify-content: center; padding: 2rem 1rem; }
    .auth-card { width: 100%; max-width: 440px; padding: 2.5rem; }
    .auth-header { text-align: center; margin-bottom: 1.75rem; }
    .logo-icon { width: 52px; height: 52px; border-radius: 14px; background: var(--accent-gradient); display: flex; align-items: center; justify-content: center; color: white; font-size: 1.6rem; margin: 0 auto 1rem; }
    .auth-header h2 { font-size: 1.6rem; margin-bottom: 0.5rem; }
    .auth-header p { color: var(--text-secondary); font-size: 0.9rem; }
    .alert-error { background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); color: #f87171; padding: 0.85rem 1rem; border-radius: var(--radius-sm); margin-bottom: 1.25rem; font-size: 0.9rem; }
    .auth-footer { text-align: center; margin-top: 1.75rem; padding-top: 1.25rem; border-top: 1px solid var(--border-color); font-size: 0.9rem; }
    .auth-footer a { color: var(--text-secondary); }
    .auth-footer a:hover { color: var(--accent-primary); }
  `]
})
export class ResetPasswordComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);

  token = '';
  newPassword = '';
  confirmPassword = '';
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.seoService.removeJsonLd();
    this.seoService.setMetaTags('Reset Password', 'Set a new password for your TechPulse account.', undefined, '/reset-password', 'website');
    this.token = this.route.snapshot.queryParams['token'] || '';
    if (!this.token) {
      this.errorMessage = 'Missing or invalid password reset token.';
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.errorMessage = '';

    if (this.newPassword.length < 8) {
      this.errorMessage = 'Password must be at least 8 characters long.';
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }

    this.loading = true;
    this.authService.resetPassword(this.token, this.newPassword).subscribe({
      next: res => {
        this.loading = false;
        this.toastService.success(res.message);
        this.router.navigate(['/login']);
      },
      error: err => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Reset link is invalid or has expired.';
      }
    });
  }
}
