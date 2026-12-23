import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SeoService } from '../../core/services/seo.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card glass-card">
        <div class="auth-header">
          <div class="logo-icon"><i class="ri-key-2-line"></i></div>
          <h2>Forgot Password</h2>
          <p>Enter your account email and we'll send a password reset link if an account exists.</p>
        </div>

        @if (submitted) {
          <div class="alert alert-success">
            <i class="ri-checkbox-circle-fill"></i> {{ message }}
          </div>
        }

        <form (submit)="onSubmit($event)">
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" [(ngModel)]="email" name="email" required placeholder="you@example.com" class="form-input" />
          </div>

          <button type="submit" [disabled]="loading" class="btn btn-primary" style="width:100%; padding:0.9rem;">
            {{ loading ? 'Sending...' : 'Send Reset Link' }}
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
    .auth-header p { color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5; }
    .alert-success { background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); color: #34d399; padding: 0.85rem 1rem; border-radius: var(--radius-sm); margin-bottom: 1.25rem; font-size: 0.9rem; }
    .auth-footer { text-align: center; margin-top: 1.75rem; padding-top: 1.25rem; border-top: 1px solid var(--border-color); font-size: 0.9rem; }
    .auth-footer a { color: var(--text-secondary); }
    .auth-footer a:hover { color: var(--accent-primary); }
  `]
})
export class ForgotPasswordComponent implements OnInit {
  private authService = inject(AuthService);
  private seoService = inject(SeoService);

  email = '';
  loading = false;
  submitted = false;
  message = '';

  ngOnInit(): void {
    this.seoService.removeJsonLd();
    this.seoService.setMetaTags('Forgot Password', 'Request a TechPulse password reset link.', undefined, '/forgot-password', 'website');
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.email.trim()) return;

    this.loading = true;
    this.authService.forgotPassword(this.email.trim()).subscribe({
      next: res => {
        this.loading = false;
        this.submitted = true;
        this.message = res.message;
      },
      error: () => {
        this.loading = false;
        this.submitted = true;
        this.message = 'If an account exists for that email, a password reset link has been sent.';
      }
    });
  }
}
