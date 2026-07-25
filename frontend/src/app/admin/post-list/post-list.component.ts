import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PostService } from '../../core/services/post.service';
import { PostList } from '../../core/models/blog.models';

@Component({
  selector: 'app-post-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="post-list-page">
      <header class="page-header">
        <div>
          <h1>Article Management</h1>
          <p>View, edit, filter, or remove blog posts across all categories.</p>
        </div>
        <a routerLink="/admin/posts/new" class="btn btn-primary">
          <i class="ri-add-line"></i> Create Article
        </a>
      </header>

      <!-- Filter Controls -->
      <div class="filters-bar glass-card">
        <div class="search-box">
          <i class="ri-search-line"></i>
          <input type="text" [(ngModel)]="searchQuery" (keyup.enter)="onSearch()" placeholder="Filter by title..." class="search-input" />
        </div>
        <button (click)="onSearch()" class="btn btn-secondary btn-sm">Filter</button>
      </div>

      <!-- Posts Table -->
      <div class="table-card glass-card">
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
                  <img [src]="p.coverImage" class="table-cover-img" alt="Cover" />
                </td>
                <td class="font-bold">
                  <a [routerLink]="['/post', p.slug]" target="_blank" title="View in reader view">
                    {{ p.title }}
                  </a>
                </td>
                <td><span class="badge badge-primary">{{ p.categoryName }}</span></td>
                <td>
                  <span [class]="p.isPublished ? 'status-published' : 'status-draft'">
                    {{ p.isPublished ? 'Published' : 'Draft' }}
                  </span>
                </td>
                <td>{{ p.viewCount }}</td>
                <td>{{ p.createdAt | date:'shortDate' }}</td>
                <td class="actions-cell">
                  <!-- Open in New Tab Icon -->
                  <a [routerLink]="['/post', p.slug]" target="_blank" class="btn-action view-btn" title="Open Article in New Tab">
                    <i class="ri-external-link-line"></i>
                  </a>
                  <!-- Edit Icon -->
                  <a [routerLink]="['/admin/posts/edit', p.id]" class="btn-action edit-btn" title="Edit Article">
                    <i class="ri-edit-line"></i>
                  </a>
                  <!-- Delete Icon -->
                  <button (click)="deletePost(p.id)" class="btn-action btn-delete" title="Delete Article">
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
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 2rem; }
    .page-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .page-header p { color: var(--text-secondary); font-size: 0.9rem; }

    .filters-bar { padding: 1rem 1.5rem; display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
    .search-box { display: flex; align-items: center; gap: 0.5rem; flex: 1; }
    .search-input { width: 100%; border: none; background: transparent; color: var(--text-primary); outline: none; font-size: 0.95rem; }

    .table-card { padding: 1.5rem; }
    .admin-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    .admin-table th, .admin-table td { padding: 0.9rem 1rem; text-align: left; border-bottom: 1px solid var(--border-color); }
    .admin-table th { color: var(--text-muted); font-weight: 600; font-size: 0.82rem; text-transform: uppercase; }
    .table-cover-img { width: 44px; height: 34px; border-radius: 6px; object-fit: cover; }
    .font-bold a { color: var(--text-primary); }
    .font-bold a:hover { color: var(--accent-primary); }
    .status-published { color: #34d399; background: rgba(16, 185, 129, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .status-draft { color: #fbbf24; background: rgba(245, 158, 11, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .actions-cell { display: flex; gap: 0.5rem; align-items: center; }
    .btn-action { background: none; border: none; font-size: 1.15rem; color: var(--text-secondary); cursor: pointer; padding: 0.35rem; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; }
    .btn-action:hover { background: var(--bg-input); }
    .view-btn:hover { color: #38bdf8; }
    .edit-btn:hover { color: var(--accent-primary); }
    .btn-delete:hover { color: #ef4444; }
    .text-center { text-align: center; color: var(--text-muted); padding: 2rem 0; }
  `]
})
export class PostListComponent implements OnInit {
  private postService = inject(PostService);

  posts: PostList[] = [];
  searchQuery = '';

  ngOnInit(): void {
    this.loadPosts();
  }

  loadPosts(): void {
    this.postService.getPosts(1, 100, undefined, undefined, this.searchQuery || undefined).subscribe(res => {
      this.posts = res.items;
    });
  }

  onSearch(): void {
    this.loadPosts();
  }

  deletePost(id: number): void {
    if (confirm('Are you sure you want to delete this article?')) {
      this.postService.deletePost(id).subscribe(() => this.loadPosts());
    }
  }
}
