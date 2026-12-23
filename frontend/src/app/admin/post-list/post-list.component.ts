import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PostService } from '../../core/services/post.service';
import { AuthService } from '../../core/services/auth.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { PagedResult, PostList } from '../../core/models/blog.models';

@Component({
  selector: 'app-post-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="post-list-page">
      <header class="page-header">
        <div>
          <h1>Article Management</h1>
          <p>View, edit, publish/unpublish, filter, or remove blog posts across all categories.</p>
        </div>
        <a routerLink="/admin/posts/new" class="btn btn-primary">
          <i class="ri-add-line"></i> Create Article
        </a>
      </header>

      <!-- Filter Controls -->
      <div class="filters-bar glass-card">
        <div class="search-box">
          <i class="ri-search-line"></i>
          <input type="text" [(ngModel)]="searchQuery" (keyup.enter)="onFilterChange()" placeholder="Filter by title or tag..." class="search-input" />
        </div>
        <select [(ngModel)]="statusFilter" (ngModelChange)="onFilterChange()" class="form-select status-select" aria-label="Filter by status">
          <option value="all">All Status</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
          <option value="draft">Draft</option>
        </select>
        <button (click)="onFilterChange()" class="btn btn-secondary btn-sm">Filter</button>
      </div>

      <!-- Posts Table -->
      <div class="table-card glass-card">
        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Cover</th>
                <th>Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Views</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (p of posts; track p.id) {
                <tr>
                  <td>
                    <img [src]="mediaUrl(p.coverImage)" class="table-cover-img" alt="Cover" />
                  </td>
                  <td class="font-bold">
                    <a [routerLink]="['/post', p.slug]" target="_blank" rel="noopener noreferrer" title="View in reader view">
                      {{ p.title }}
                    </a>
                  </td>
                  <td><span class="badge badge-primary">{{ p.categoryName }}</span></td>
                  <td>
                    <span [class]="p.isScheduled ? 'status-scheduled' : (p.isPublished ? 'status-published' : 'status-draft')">
                      {{ p.isScheduled ? 'Scheduled' : (p.isPublished ? 'Published' : 'Draft') }}
                    </span>
                    @if (p.isScheduled && p.publishedAt) {
                      <div class="scheduled-time">{{ p.publishedAt | date:'short' }}</div>
                    }
                  </td>
                  <td>{{ p.viewCount | number }}</td>
                  <td>{{ p.createdAt | date:'shortDate' }}</td>
                  <td class="actions-cell">
                    <!-- Open in New Tab Icon -->
                    <a [routerLink]="['/post', p.slug]" target="_blank" rel="noopener noreferrer" class="btn-action view-btn" title="Open Article in New Tab">
                      <i class="ri-external-link-line"></i>
                    </a>
                    <!-- Publish/Unpublish Toggle -->
                    <button (click)="togglePublish(p)" class="btn-action toggle-btn" [title]="p.isPublished ? 'Move to Draft' : 'Publish Article'">
                      <i [class]="p.isPublished ? 'ri-eye-off-line' : 'ri-upload-cloud-line'"></i>
                    </button>
                    <!-- Edit Icon -->
                    <a [routerLink]="['/admin/posts/edit', p.id]" class="btn-action edit-btn" title="Edit Article">
                      <i class="ri-edit-line"></i>
                    </a>
                    <!-- Delete Icon -->
                    <button (click)="deletePost(p)" class="btn-action btn-delete" title="Delete Article">
                      <i class="ri-delete-bin-line"></i>
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="text-center">No posts found.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (pagedResult && pagedResult.totalPages > 1) {
          <div class="pagination">
            <button [disabled]="!pagedResult.hasPreviousPage" (click)="changePage(page - 1)" class="btn btn-secondary btn-sm">
              Previous
            </button>
            <span class="page-indicator">Page {{ pagedResult.pageNumber }} of {{ pagedResult.totalPages }}</span>
            <button [disabled]="!pagedResult.hasNextPage" (click)="changePage(page + 1)" class="btn btn-secondary btn-sm">
              Next
            </button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem; }
    .page-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .page-header p { color: var(--text-secondary); font-size: 0.9rem; }

    .filters-bar { padding: 1rem 1.5rem; display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
    .search-box { display: flex; align-items: center; gap: 0.5rem; flex: 1; min-width: 200px; }
    .search-input { width: 100%; border: none; background: transparent; color: var(--text-primary); outline: none; font-size: 0.95rem; }
    .status-select { width: auto; padding: 0.45rem 0.85rem; font-size: 0.88rem; }

    .table-card { padding: 1.5rem; }
    .table-wrap { overflow-x: auto; }
    .admin-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    .admin-table th, .admin-table td { padding: 0.9rem 1rem; text-align: left; border-bottom: 1px solid var(--border-color); }
    .admin-table th { color: var(--text-muted); font-weight: 600; font-size: 0.82rem; text-transform: uppercase; }
    .table-cover-img { width: 44px; height: 34px; border-radius: 6px; object-fit: cover; }
    .font-bold a { color: var(--text-primary); }
    .font-bold a:hover { color: var(--accent-primary); }
    .status-published { color: #34d399; background: rgba(16, 185, 129, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .status-scheduled { color: #38bdf8; background: rgba(56, 189, 248, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .status-draft { color: #fbbf24; background: rgba(245, 158, 11, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .scheduled-time { font-size: 0.72rem; color: var(--text-muted); margin-top: 0.25rem; }
    .actions-cell { display: flex; gap: 0.4rem; align-items: center; }
    .btn-action { background: none; border: none; font-size: 1.15rem; color: var(--text-secondary); cursor: pointer; padding: 0.35rem; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; }
    .btn-action:hover { background: var(--bg-input); }
    .view-btn:hover { color: #38bdf8; }
    .toggle-btn:hover { color: #fbbf24; }
    .edit-btn:hover { color: var(--accent-primary); }
    .btn-delete:hover { color: #ef4444; }
    .text-center { text-align: center; color: var(--text-muted); padding: 2rem 0; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 1rem; margin-top: 1.5rem; }
    .page-indicator { color: var(--text-secondary); font-size: 0.88rem; }
  `]
})
export class PostListComponent implements OnInit {
  private postService = inject(PostService);
  private authService = inject(AuthService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);
  private confirmService = inject(ConfirmService);

  pagedResult: PagedResult<PostList> | null = null;
  posts: PostList[] = [];
  searchQuery = '';
  statusFilter = 'all';
  page = 1;
  pageSize = 15;

  ngOnInit(): void {
    this.loadPosts();
  }

  mediaUrl(path: string): string {
    return this.seoService.resolveMediaUrl(path) || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=400&q=80';
  }

  loadPosts(): void {
    this.postService
      .getPosts(
        this.page,
        this.pageSize,
        undefined,
        undefined,
        this.searchQuery.trim() || undefined,
        'newest',
        this.statusFilter === 'all' ? undefined : this.statusFilter,
        !this.authService.isEditorOrAdmin()
      )
      .subscribe({
        next: res => {
          this.pagedResult = res;
          this.posts = res.items;
        },
        error: () => this.toastService.error('Could not load articles.')
      });
  }

  onFilterChange(): void {
    this.page = 1;
    this.loadPosts();
  }

  changePage(newPage: number): void {
    this.page = newPage;
    this.loadPosts();
  }

  togglePublish(post: PostList): void {
    const nextState = !post.isPublished;
    this.postService.setPublishStatus(post.id, nextState).subscribe({
      next: () => {
        post.isPublished = nextState;
        if (!nextState) {
          post.isScheduled = false;
        }
        this.toastService.success(nextState ? 'Article published.' : 'Article moved to drafts.');
        this.loadPosts();
      },
      error: () => this.toastService.error('Could not update publish status.')
    });
  }

  async deletePost(post: PostList): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Article',
      message: `Are you sure you want to permanently delete "${post.title}"?`,
      confirmText: 'Delete',
      danger: true
    });
    if (!confirmed) return;

    this.postService.deletePost(post.id).subscribe({
      next: () => {
        this.toastService.success('Article deleted.');
        this.loadPosts();
      },
      error: () => this.toastService.error('Could not delete article.')
    });
  }
}
