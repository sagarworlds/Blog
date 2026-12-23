import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PostService } from '../../core/services/post.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { DashboardStats, PostList } from '../../core/models/blog.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard-page">
      <header class="dashboard-header">
        <h1>Dashboard Overview</h1>
        <p>Monitor live publication metrics, pending moderation queues, and reader engagement.</p>
      </header>

      <!-- Stat Cards Grid -->
      <div class="stats-grid">
        <div class="stat-card glass-card">
          <div class="stat-icon icon-purple"><i class="ri-article-line"></i></div>
          <div>
            <span class="stat-label">Total Posts</span>
            <h3 class="stat-value">{{ stats?.totalPosts ?? 0 }}</h3>
            <span class="stat-sub">{{ stats?.publishedPosts ?? 0 }} live &bull; {{ stats?.scheduledPosts ?? 0 }} scheduled &bull; {{ stats?.draftPosts ?? 0 }} drafts</span>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon icon-blue"><i class="ri-eye-line"></i></div>
          <div>
            <span class="stat-label">Total Views (All Posts)</span>
            <h3 class="stat-value">{{ stats?.totalViews ?? 0 | number }}</h3>
            <span class="stat-sub">{{ stats?.categoriesCount ?? 0 }} categories</span>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon icon-amber"><i class="ri-chat-check-line"></i></div>
          <div>
            <span class="stat-label">Pending Comments</span>
            <h3 class="stat-value">{{ stats?.pendingComments ?? 0 }}</h3>
            <span class="stat-sub">{{ stats?.totalComments ?? 0 }} total comments</span>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon icon-pink"><i class="ri-mail-line"></i></div>
          <div>
            <span class="stat-label">Unread Messages</span>
            <h3 class="stat-value">{{ stats?.unreadMessages ?? 0 }}</h3>
            <span class="stat-sub">{{ stats?.totalMessages ?? 0 }} total inquiries</span>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon icon-green"><i class="ri-newspaper-line"></i></div>
          <div>
            <span class="stat-label">Newsletter Subscribers</span>
            <h3 class="stat-value">{{ stats?.newsletterSubscribers ?? 0 }}</h3>
            <span class="stat-sub">Active readers</span>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon icon-cyan"><i class="ri-team-line"></i></div>
          <div>
            <span class="stat-label">Editorial Team</span>
            <h3 class="stat-value">{{ stats?.usersCount ?? 0 }}</h3>
            <span class="stat-sub">Admin, editor &amp; author accounts</span>
          </div>
        </div>
      </div>

      <!-- Quick Action Buttons -->
      <div class="quick-actions">
        <a routerLink="/admin/posts/new" class="btn btn-primary"><i class="ri-add-line"></i> New Article</a>
        <a routerLink="/admin/comments" class="btn btn-secondary"><i class="ri-chat-check-line"></i> Moderate Comments</a>
        <a routerLink="/admin/categories" class="btn btn-secondary"><i class="ri-folder-add-line"></i> Manage Categories</a>
        <a routerLink="/admin/messages" class="btn btn-secondary"><i class="ri-mail-open-line"></i> View Messages</a>
        @if (authService.isAdmin()) {
          <a routerLink="/admin/users" class="btn btn-secondary"><i class="ri-user-settings-line"></i> Manage Users</a>
        }
      </div>

      <!-- Recent Posts Table -->
      <section class="recent-posts-section glass-card">
        <div class="card-header">
          <h3>Recent Publications</h3>
          <a routerLink="/admin/posts" class="btn btn-secondary btn-sm">View All</a>
        </div>

        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Views</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (p of recentPosts; track p.id) {
                <tr>
                  <td class="font-bold">{{ p.title }}</td>
                  <td><span class="badge badge-primary">{{ p.categoryName }}</span></td>
                  <td>
                    <span [class]="p.isScheduled ? 'status-scheduled' : (p.isPublished ? 'status-published' : 'status-draft')">
                      {{ p.isScheduled ? 'Scheduled' : (p.isPublished ? 'Published' : 'Draft') }}
                    </span>
                  </td>
                  <td>{{ p.viewCount | number }}</td>
                  <td>{{ p.createdAt | date:'shortDate' }}</td>
                  <td class="action-icons">
                    <a [routerLink]="['/post', p.slug]" target="_blank" rel="noopener noreferrer" class="btn-icon" title="Open in New Tab">
                      <i class="ri-external-link-line"></i>
                    </a>
                    <a [routerLink]="['/admin/posts/edit', p.id]" class="btn-icon" title="Edit Article">
                      <i class="ri-edit-line"></i>
                    </a>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:2rem;">No posts yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .dashboard-header { margin-bottom: 2rem; }
    .dashboard-header h1 { font-size: 2rem; margin-bottom: 0.4rem; }
    .dashboard-header p { color: var(--text-secondary); font-size: 0.95rem; }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1.25rem;
      margin-bottom: 2rem;
    }
    .stat-card { padding: 1.35rem; display: flex; align-items: center; gap: 1rem; }
    .stat-icon {
      width: 50px;
      height: 50px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
      color: white;
      flex-shrink: 0;
    }
    .icon-purple { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
    .icon-blue { background: linear-gradient(135deg, #3b82f6, #06b6d4); }
    .icon-amber { background: linear-gradient(135deg, #f59e0b, #ea580c); }
    .icon-green { background: linear-gradient(135deg, #10b981, #059669); }
    .icon-pink { background: linear-gradient(135deg, #ec4899, #f43f5e); }
    .icon-cyan { background: linear-gradient(135deg, #06b6d4, #6366f1); }
    .stat-label { font-size: 0.82rem; color: var(--text-secondary); }
    .stat-value { font-size: 1.75rem; margin: 0.15rem 0; }
    .stat-sub { font-size: 0.78rem; color: var(--text-muted); }

    .quick-actions { display: flex; flex-wrap: wrap; gap: 0.85rem; margin-bottom: 2rem; }
    .recent-posts-section { padding: 1.75rem; }
    .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem; }
    .table-wrap { overflow-x: auto; }
    .admin-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    .admin-table th, .admin-table td { padding: 0.9rem 1rem; text-align: left; border-bottom: 1px solid var(--border-color); }
    .admin-table th { color: var(--text-muted); font-weight: 600; font-size: 0.82rem; text-transform: uppercase; }
    .font-bold { font-weight: 600; color: var(--text-primary); }
    .status-published { color: #34d399; background: rgba(16, 185, 129, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .status-scheduled { color: #38bdf8; background: rgba(56, 189, 248, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .status-draft { color: #fbbf24; background: rgba(245, 158, 11, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .action-icons { display: flex; gap: 0.65rem; }
    .btn-icon { color: var(--accent-primary); font-size: 1.15rem; }
  `]
})
export class DashboardComponent implements OnInit {
  private postService = inject(PostService);
  private toastService = inject(ToastService);
  authService = inject(AuthService);

  stats: DashboardStats | null = null;
  recentPosts: PostList[] = [];

  ngOnInit(): void {
    this.postService.getDashboardStats().subscribe({
      next: res => this.stats = res,
      error: () => this.toastService.error('Could not load dashboard metrics.')
    });

    this.postService.getPosts(1, 6).subscribe({
      next: res => this.recentPosts = res.items,
      error: () => this.toastService.error('Could not load recent articles.')
    });
  }
}
