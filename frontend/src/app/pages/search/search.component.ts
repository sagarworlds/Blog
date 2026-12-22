import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PostService } from '../../core/services/post.service';
import { CategoryService } from '../../core/services/category.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { Category, PostList, PagedResult } from '../../core/models/blog.models';
import { PostCardComponent } from '../../shared/components/post-card/post-card.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PostCardComponent],
  template: `
    <div class="container search-page">
      <header class="search-header">
        <h1 class="page-title">Search & <span class="gradient-text">Explore</span></h1>
        <p class="page-subtitle">Search across all blog posts by title, technology tag, category, or content keywords.</p>

        <form (submit)="onSearchSubmit($event)" class="search-box glass-card">
          <i class="ri-search-line search-icon"></i>
          <input
            type="text"
            [(ngModel)]="query"
            name="searchQuery"
            placeholder="Type technology (e.g. .NET 10, Angular, EF Core)..."
            class="search-input"
          />
          <button type="submit" class="btn btn-primary">Search</button>
        </form>

        <div class="filter-bar">
          <select [(ngModel)]="categoryFilter" (ngModelChange)="applyFilters()" class="form-select filter-select" aria-label="Filter by category">
            <option value="">All Categories</option>
            @for (cat of categories; track cat.id) {
              <option [value]="cat.slug">{{ cat.name }}</option>
            }
          </select>

          <select [(ngModel)]="sortBy" (ngModelChange)="applyFilters()" class="form-select filter-select" aria-label="Sort results">
            <option value="newest">Newest First</option>
            <option value="views">Most Viewed</option>
            <option value="oldest">Oldest First</option>
          </select>

          @if (query || tagFilter || categoryFilter) {
            <button type="button" (click)="clearFilters()" class="btn btn-secondary btn-sm">
              <i class="ri-close-line"></i> Clear Filters
            </button>
          }
        </div>
      </header>

      <main class="results-section">
        <div class="results-meta">
          @if (tagFilter) {
            <h2>Filtered by Tag: <span class="badge badge-primary">#{{ tagFilter }}</span></h2>
          } @else if (query) {
            <h2>Results for "{{ query }}"</h2>
          } @else if (categoryFilter) {
            <h2>Category: {{ categoryName() }}</h2>
          } @else {
            <h2>All Articles</h2>
          }
          @if (pagedResult) {
            <span class="count-badge">{{ pagedResult.totalItems }} articles found</span>
          }
        </div>

        @if (loading) {
          <div class="loading-grid">
            @for (i of [1,2,3,4]; track i) {
              <div class="skeleton-card glass-card"></div>
            }
          </div>
        } @else if (pagedResult && pagedResult.items.length > 0) {
          <div class="posts-grid">
            @for (post of pagedResult.items; track post.id) {
              <app-post-card [post]="post"></app-post-card>
            }
          </div>

          @if (pagedResult.totalPages > 1) {
            <div class="pagination">
              <button
                [disabled]="!pagedResult.hasPreviousPage"
                (click)="changePage(page - 1)"
                class="btn btn-secondary btn-sm"
              >
                <i class="ri-arrow-left-s-line"></i> Previous
              </button>
              <span class="page-indicator">Page {{ pagedResult.pageNumber }} of {{ pagedResult.totalPages }}</span>
              <button
                [disabled]="!pagedResult.hasNextPage"
                (click)="changePage(page + 1)"
                class="btn btn-secondary btn-sm"
              >
                Next <i class="ri-arrow-right-s-line"></i>
              </button>
            </div>
          }
        } @else {
          <div class="no-results glass-card">
            <i class="ri-search-eye-line empty-icon"></i>
            <h3>No articles match your query</h3>
            <p>Try searching for ".NET", "Angular", "EF Core", or "Architecture".</p>
          </div>
        }
      </main>
    </div>
  `,
  styles: [`
    .search-page { padding: 3rem 0; }
    .search-header { text-align: center; max-width: 780px; margin: 0 auto 3rem; }
    .page-title { font-size: 2.5rem; margin-bottom: 0.75rem; }
    .page-subtitle { color: var(--text-secondary); font-size: 1.05rem; margin-bottom: 2rem; }
    .search-box {
      display: flex;
      align-items: center;
      padding: 0.5rem 0.5rem 0.5rem 1.25rem;
      gap: 0.75rem;
      margin-bottom: 1.25rem;
    }
    .search-icon { font-size: 1.4rem; color: var(--text-muted); }
    .search-input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-family: 'Inter', sans-serif;
      font-size: 1.05rem;
      outline: none;
    }
    .filter-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 0.75rem;
    }
    .filter-select { width: auto; min-width: 170px; padding: 0.55rem 0.9rem; font-size: 0.9rem; }
    .results-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 2rem;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 1rem;
    }
    .results-meta h2 { font-size: 1.4rem; }
    .count-badge { color: var(--text-muted); font-size: 0.9rem; }
    .posts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.75rem;
    }
    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1.5rem;
      margin-top: 2.5rem;
    }
    .page-indicator { font-size: 0.9rem; color: var(--text-secondary); font-weight: 500; }
    .no-results { text-align: center; padding: 4rem 2rem; }
    .empty-icon { font-size: 3.5rem; color: var(--text-muted); margin-bottom: 1rem; }
    .loading-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.75rem;
    }
    .skeleton-card { height: 360px; }
  `]
})
export class SearchComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private postService = inject(PostService);
  private categoryService = inject(CategoryService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);

  query = '';
  tagFilter = '';
  categoryFilter = '';
  sortBy = 'newest';
  page = 1;
  pageSize = 9;
  categories: Category[] = [];
  pagedResult: PagedResult<PostList> | null = null;
  loading = true;

  ngOnInit(): void {
    this.seoService.removeJsonLd();
    this.seoService.setMetaTags(
      'Search Articles',
      'Search technical blog posts across categories, tags, and content keywords.',
      undefined,
      '/search',
      'website'
    );

    this.categoryService.getCategories().subscribe({
      next: res => this.categories = res,
      error: () => {}
    });

    this.route.queryParams.subscribe(params => {
      this.query = params['q'] || '';
      this.tagFilter = params['tag'] || '';
      this.categoryFilter = params['category'] || '';
      this.sortBy = params['sort'] || 'newest';
      this.page = Math.max(1, Number(params['page']) || 1);
      this.executeSearch();
    });
  }

  executeSearch(): void {
    this.loading = true;
    this.postService
      .getPosts(
        this.page,
        this.pageSize,
        this.categoryFilter || undefined,
        this.tagFilter || undefined,
        this.query || undefined,
        this.sortBy
      )
      .subscribe({
        next: (res) => {
          this.pagedResult = res;
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.toastService.error('Search failed. Please try again.');
        }
      });
  }

  onSearchSubmit(event: Event): void {
    event.preventDefault();
    this.page = 1;
    this.syncQueryParams();
  }

  applyFilters(): void {
    this.page = 1;
    this.syncQueryParams();
  }

  clearFilters(): void {
    this.query = '';
    this.tagFilter = '';
    this.categoryFilter = '';
    this.sortBy = 'newest';
    this.page = 1;
    this.syncQueryParams();
  }

  changePage(newPage: number): void {
    this.page = newPage;
    this.syncQueryParams();
  }

  categoryName(): string {
    return this.categories.find(c => c.slug === this.categoryFilter)?.name || this.categoryFilter;
  }

  private syncQueryParams(): void {
    this.router.navigate(['/search'], {
      queryParams: {
        q: this.query.trim() || null,
        tag: this.tagFilter || null,
        category: this.categoryFilter || null,
        sort: this.sortBy !== 'newest' ? this.sortBy : null,
        page: this.page > 1 ? this.page : null
      }
    });
  }
}
