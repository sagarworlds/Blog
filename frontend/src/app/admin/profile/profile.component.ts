import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { UploadService } from '../../core/services/upload.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { UpdateProfileRequest } from '../../core/models/blog.models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="profile-page">
      <header class="page-header">
        <div>
          <h1>Author Profile & Security</h1>
          <p>Update your public author bio, avatar, and administrator password.</p>
        </div>
      </header>

      <div class="profile-grid">
        <!-- Profile Details -->
        <form (submit)="saveProfile($event)" class="profile-card glass-card">
          <h2>Public Author Details</h2>

          @if (profile.avatarUrl) {
            <div class="avatar-preview">
              <img [src]="mediaUrl(profile.avatarUrl)" alt="Avatar Preview" />
            </div>
          }

          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" [(ngModel)]="profile.fullName" name="fullName" required minlength="2" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Bio</label>
            <textarea [(ngModel)]="profile.bio" name="bio" rows="4" placeholder="Short author biography..." class="form-textarea"></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">Upload Avatar Image</label>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" (change)="onAvatarSelected($event)" class="form-input file-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Or Avatar URL</label>
            <input type="text" [(ngModel)]="profile.avatarUrl" name="avatarUrl" placeholder="https://..." class="form-input" />
          </div>

          <button type="submit" [disabled]="savingProfile" class="btn btn-primary">
            {{ savingProfile ? 'Saving...' : 'Save Profile' }}
          </button>
        </form>

        <!-- Password Change -->
        <form (submit)="changePassword($event)" class="profile-card glass-card">
          <h2>Change Password</h2>

          <div class="form-group">
            <label class="form-label">Current Password</label>
            <input type="password" [(ngModel)]="currentPassword" name="currentPassword" required autocomplete="current-password" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">New Password (min 8 characters)</label>
            <input type="password" [(ngModel)]="newPassword" name="newPassword" required minlength="8" autocomplete="new-password" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Confirm New Password</label>
            <input type="password" [(ngModel)]="confirmPassword" name="confirmPassword" required minlength="8" autocomplete="new-password" class="form-input" />
          </div>

          <button type="submit" [disabled]="changingPassword" class="btn btn-primary">
            {{ changingPassword ? 'Updating...' : 'Update Password' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom: 2rem; }
    .page-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .page-header p { color: var(--text-secondary); font-size: 0.9rem; }
    .profile-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 2rem; }
    .profile-card { padding: 2rem; }
    .profile-card h2 { font-size: 1.25rem; margin-bottom: 1.5rem; }
    .avatar-preview { margin-bottom: 1.25rem; }
    .avatar-preview img { width: 84px; height: 84px; border-radius: 50%; object-fit: cover; border: 2px solid var(--accent-primary); }
    .file-input { padding: 0.55rem; font-size: 0.85rem; }
  `]
})
export class ProfileComponent implements OnInit {
  private authService = inject(AuthService);
  private uploadService = inject(UploadService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);

  profile: UpdateProfileRequest = {
    fullName: '',
    bio: '',
    avatarUrl: ''
  };
  savingProfile = false;

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  changingPassword = false;

  ngOnInit(): void {
    this.authService.getProfile().subscribe({
      next: user => {
        this.profile = {
          fullName: user.fullName,
          bio: user.bio || '',
          avatarUrl: user.avatarUrl || ''
        };
      },
      error: () => this.toastService.error('Could not load profile.')
    });
  }

  mediaUrl(path?: string): string {
    return this.seoService.resolveMediaUrl(path);
  }

  onAvatarSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    this.uploadService.uploadImage(file).subscribe({
      next: res => {
        this.profile.avatarUrl = res.url;
        this.toastService.success('Avatar uploaded. Click Save Profile to apply.');
      },
      error: err => this.toastService.error(err.error?.message || 'Avatar upload failed.')
    });
  }

  saveProfile(event: Event): void {
    event.preventDefault();
    this.savingProfile = true;
    this.authService.updateProfile(this.profile).subscribe({
      next: () => {
        this.savingProfile = false;
        this.toastService.success('Profile updated successfully.');
      },
      error: err => {
        this.savingProfile = false;
        this.toastService.error(err.error?.message || 'Failed to update profile.');
      }
    });
  }

  changePassword(event: Event): void {
    event.preventDefault();
    if (this.newPassword !== this.confirmPassword) {
      this.toastService.error('New password and confirmation do not match.');
      return;
    }

    this.changingPassword = true;
    this.authService.changePassword({
      currentPassword: this.currentPassword,
      newPassword: this.newPassword
    }).subscribe({
      next: () => {
        this.changingPassword = false;
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.toastService.success('Password updated successfully.');
      },
      error: err => {
        this.changingPassword = false;
        this.toastService.error(err.error?.message || 'Failed to update password.');
      }
    });
  }
}
