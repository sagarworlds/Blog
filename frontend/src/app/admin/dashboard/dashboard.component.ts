import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PostService } from '../../core/services/post.service';
import { CategoryService } from '../../core/services/category.service';
import { ContactService } from '../../core/services/contact.service';
import { PostList, Category, ContactMessage } from '../../core/models/blog.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard-page">
      <header class="dashboard-header">
        <h1>Dashboard Overview</h1>
        <p>Monitor publication metrics, recent posts, and reader messages.</p>
      </header>

      <!-- Stat Cards Grid -->
      <div class="stats-grid">
        <div class="stat-card glass-card">
          <div class="stat-icon icon-purple"><i class="ri-article-line"></i></div>
          <div>
            <span class="stat-label">Total Posts</span>
            <h3 class="stat-value">{{ totalPosts }}</h3>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon icon-blue"><i class="ri-eye-line"></i></div>
          <div>
            <span class="stat-label">Total Views</span>
            <h3 class="stat-value">{{ totalViews }}</h3>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon icon-green"><i class="ri-folders-line"></i></div>
          <div>
            <span class="stat-label">Categories</span>
            <h3 class="stat-value">{{ categoriesCount }}</h3>
          </div>
        </div>

        <div class="stat-card glass-card">
          <div class="stat-icon icon-pink"><i class="ri-mail-line"></i></div>
          <div>
            <span class="stat-label">Contact Messages</span>
            <h3 class="stat-value">{{ messagesCount }}</h3>
          </div>
        </div>
      </div>

      <!-- Quick Action Buttons -->
      <div class="quick-actions">
        <a routerLink="/admin/posts/new" class="btn btn-primary"><i class="ri-add-line"></i> New Article</a>
        <a routerLink="/admin/categories" class="btn btn-secondary"><i class="ri-folder-add-line"></i> Manage Categories</a>
        <a routerLink="/admin/messages" class="btn btn-secondary"><i class="ri-mail-open-line"></i> View Messages</a>
      </div>

      <!-- Recent Posts Table -->
      <section class="recent-posts-section glass-card">
        <div class="card-header">
          <h3>Recent Publications</h3>
          <a routerLink="/admin/posts" class="btn btn-secondary btn-sm">View All</a>
        </div>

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
                  <span [class]="p.isPublished ? 'status-published' : 'status-draft'">
                    {{ p.isPublished ? 'Published' : 'Draft' }}
                  </span>
                </td>
                <td>{{ p.viewCount }}</td>
                <td>{{ p.createdAt | date:'shortDate' }}</td>
                <td>
                  <a [routerLink]="['/admin/posts/edit', p.id]" class="btn-icon" title="Edit Article"><i class="ri-edit-line"></i></a>
                </td>
              </tr>
            }
          </tbody>
        </table>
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
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    .stat-card {
      padding: 1.5rem;
      display: flex;
      align-items: center;
      gap: 1.25rem;
    }
    .stat-icon {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.6rem;
      color: white;
    }
    .icon-purple { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
    .icon-blue { background: linear-gradient(135deg, #3b82f6, #06b6d4); }
    .icon-green { background: linear-gradient(135deg, #10b981, #059669); }
    .icon-pink { background: linear-gradient(135deg, #ec4899, #f43f5e); }
    .stat-label { font-size: 0.85rem; color: var(--text-secondary); }
    .stat-value { font-size: 1.8rem; margin-top: 0.2rem; }

    .quick-actions {
      display: flex;
      gap: 1rem;
      margin-bottom: 2rem;
    }

    .recent-posts-section {
      padding: 1.75rem;
    }
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1.5rem;
    }
    .admin-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.92rem;
    }
    .admin-table th, .admin-table td {
      padding: 0.9rem 1rem;
      text-align: left;
      border-bottom: 1px solid var(--border-color);
    }
    .admin-table th {
      color: var(--text-muted);
      font-weight: 600;
      font-size: 0.82rem;
      text-transform: uppercase;
    }
    .font-bold { font-weight: 600; color: var(--text-primary); }
    .status-published {
      color: #34d399;
      background: rgba(16, 185, 129, 0.15);
      padding: 0.2rem 0.6rem;
      border-radius: var(--radius-full);
      font-size: 0.78rem;
      font-weight: 600;
    }
    .status-draft {
      color: #fbbf24;
      background: rgba(245, 158, 11, 0.15);
      padding: 0.2rem 0.6rem;
      border-radius: var(--radius-full);
      font-size: 0.78rem;
      font-weight: 600;
    }
    .btn-icon {
      color: var(--accent-primary);
      font-size: 1.2rem;
    }
  `]
})
export class DashboardComponent implements OnInit {
  private postService = inject(PostService);
  private categoryService = inject(CategoryService);
  private contactService = inject(ContactService);

  totalPosts = 0;
  totalViews = 0;
  categoriesCount = 0;
  messagesCount = 0;
  recentPosts: PostList[] = [];

  ngOnInit(): void {
    this.postService.getPosts(1, 10).subscribe(res => {
      this.recentPosts = res.items;
      this.totalPosts = res.totalItems;
      this.totalViews = res.items.reduce((acc, p) => acc + p.viewCount, 0);
    });

    this.categoryService.getCategories().subscribe(res => this.categoriesCount = res.length);
    this.contactService.getMessages().subscribe(res => this.messagesCount = res.length);
  }
}
