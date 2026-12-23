import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { AdminUser, CreateUserRequest } from '../../core/models/blog.models';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="users-page">
      <header class="page-header">
        <div>
          <h1>Team & Roles</h1>
          <p>Manage Admin, Editor, and Author accounts and permissions.</p>
        </div>
      </header>

      <div class="users-grid">
        <!-- Create User Form -->
        <form (submit)="createUser($event)" class="form-card glass-card">
          <h3>Add Team Member</h3>

          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" [(ngModel)]="form.fullName" name="fullName" required minlength="2" class="form-input" placeholder="Jane Writer" />
          </div>

          <div class="form-group">
            <label class="form-label">Username</label>
            <input type="text" [(ngModel)]="form.username" name="username" required minlength="3" class="form-input" placeholder="janewriter" />
          </div>

          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" [(ngModel)]="form.email" name="email" required class="form-input" placeholder="jane@techpulse.dev" />
          </div>

          <div class="form-group">
            <label class="form-label">Temporary Password (min 8 chars)</label>
            <input type="password" [(ngModel)]="form.password" name="password" required minlength="8" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Role</label>
            <select [(ngModel)]="form.role" name="role" class="form-select">
              <option value="Author">Author (own posts only)</option>
              <option value="Editor">Editor (all posts, categories, comments, messages)</option>
              <option value="Admin">Admin (full access)</option>
            </select>
          </div>

          <button type="submit" [disabled]="saving" class="btn btn-primary btn-sm">
            {{ saving ? 'Creating...' : 'Create User' }}
          </button>
        </form>

        <!-- Users List -->
        <div class="list-card glass-card">
          <div class="table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Posts</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                @for (u of users; track u.id) {
                  <tr>
                    <td>
                      <strong>{{ u.fullName }}</strong>
                      <div class="sub">{{ u.email }}</div>
                    </td>
                    <td>
                      <select
                        [ngModel]="u.role"
                        (ngModelChange)="updateUser(u, $event, u.isActive)"
                        class="form-select role-select"
                        aria-label="Change role"
                      >
                        <option value="Author">Author</option>
                        <option value="Editor">Editor</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </td>
                    <td>{{ u.postCount }}</td>
                    <td>
                      <span [class]="u.isActive ? 'status-active' : 'status-inactive'">
                        {{ u.isActive ? 'Active' : 'Disabled' }}
                      </span>
                    </td>
                    <td>
                      <button
                        (click)="updateUser(u, u.role, !u.isActive)"
                        class="btn btn-secondary btn-sm"
                        [disabled]="u.id === currentUserId"
                      >
                        {{ u.isActive ? 'Disable' : 'Enable' }}
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom: 2rem; }
    .page-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .page-header p { color: var(--text-secondary); font-size: 0.9rem; }
    .users-grid { display: grid; grid-template-columns: 340px 1fr; gap: 2rem; }
    .form-card { padding: 1.75rem; }
    .form-card h3 { margin-bottom: 1.25rem; }
    .list-card { padding: 1.5rem; }
    .table-wrap { overflow-x: auto; }
    .admin-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .admin-table th, .admin-table td { padding: 0.85rem 0.9rem; text-align: left; border-bottom: 1px solid var(--border-color); }
    .admin-table th { color: var(--text-muted); font-weight: 600; font-size: 0.8rem; text-transform: uppercase; }
    .sub { color: var(--text-muted); font-size: 0.8rem; }
    .role-select { width: auto; padding: 0.35rem 0.6rem; font-size: 0.85rem; }
    .status-active { color: #34d399; background: rgba(16, 185, 129, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .status-inactive { color: #f87171; background: rgba(239, 68, 68, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    @media (max-width: 960px) { .users-grid { grid-template-columns: 1fr; } }
  `]
})
export class UsersComponent implements OnInit {
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  users: AdminUser[] = [];
  saving = false;
  form: CreateUserRequest = {
    username: '',
    email: '',
    fullName: '',
    password: '',
    role: 'Author'
  };

  get currentUserId(): number | undefined {
    return this.authService.currentUser()?.userId;
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.authService.getUsers().subscribe({
      next: res => this.users = res,
      error: () => this.toastService.error('Could not load users.')
    });
  }

  createUser(event: Event): void {
    event.preventDefault();
    this.saving = true;
    this.authService.createUser(this.form).subscribe({
      next: () => {
        this.saving = false;
        this.toastService.success('User account created.');
        this.form = { username: '', email: '', fullName: '', password: '', role: 'Author' };
        this.loadUsers();
      },
      error: err => {
        this.saving = false;
        this.toastService.error(err.error?.message || 'Could not create user.');
      }
    });
  }

  updateUser(user: AdminUser, role: string, isActive: boolean): void {
    this.authService.updateUser(user.id, { role: role as 'Admin' | 'Editor' | 'Author', isActive }).subscribe({
      next: updated => {
        user.role = updated.role;
        user.isActive = updated.isActive;
        this.toastService.success(`Updated ${updated.username}.`);
      },
      error: err => {
        this.toastService.error(err.error?.message || 'Could not update user.');
        this.loadUsers();
      }
    });
  }
}
