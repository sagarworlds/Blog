import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PostService } from '../../core/services/post.service';
import { SeoService } from '../../core/services/seo.service';
import { PostList, PagedResult } from '../../core/models/blog.models';
import { PostCardComponent } from '../../shared/components/post-card/post-card.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PostCardComponent],
  template: `
    <div class="container search-page">
      <header class="search-header">
        <h1 class="page-title">Search & <span class="gradient-text">Explore</span></h1>
        <p class="page-subtitle">Search across all blog posts by title, technology tag, or content keywords.</p>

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
      </header>

      <main class="results-section">
        <div class="results-meta">
          @if (tagFilter) {
            <h2>Filtered by Tag: <span class="badge badge-primary">#{{ tagFilter }}</span></h2>
          } @else if (query) {
            <h2>Results for "{{ query }}"</h2>
          } @else {
            <h2>All Articles</h2>
          }
          @if (pagedResult) {
            <span class="count-badge">{{ pagedResult.totalItems }} articles found</span>
          }
        </div>

        @if (loading) {
          <div class="loading-grid">
            <div class="skeleton-card glass-card" *ngFor="let i of [1,2,3,4]"></div>
          </div>
        } @else if (pagedResult && pagedResult.items.length > 0) {
          <div class="posts-grid">
            @for (post of pagedResult.items; track post.id) {
              <app-post-card [post]="post"></app-post-card>
            }
          </div>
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
    .search-page {
      padding: 3rem 0;
    }
    .search-header {
      text-align: center;
      max-width: 750px;
      margin: 0 auto 3.5rem;
    }
    .page-title {
      font-size: 2.5rem;
      margin-bottom: 0.75rem;
    }
    .page-subtitle {
      color: var(--text-secondary);
      font-size: 1.05rem;
      margin-bottom: 2rem;
    }
    .search-box {
      display: flex;
      align-items: center;
      padding: 0.5rem 0.5rem 0.5rem 1.25rem;
      gap: 0.75rem;
    }
    .search-icon {
      font-size: 1.4rem;
      color: var(--text-muted);
    }
    .search-input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-family: 'Inter', sans-serif;
      font-size: 1.05rem;
      outline: none;
    }
    .results-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 2rem;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 1rem;
    }
    .results-meta h2 {
      font-size: 1.4rem;
    }
    .count-badge {
      color: var(--text-muted);
      font-size: 0.9rem;
    }
    .posts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.75rem;
    }
    .no-results {
      text-align: center;
      padding: 4rem 2rem;
    }
    .empty-icon {
      font-size: 3.5rem;
      color: var(--text-muted);
      margin-bottom: 1rem;
    }
    .loading-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.75rem;
    }
    .skeleton-card {
      height: 360px;
    }
  `]
})
export class SearchComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private postService = inject(PostService);
  private seoService = inject(SeoService);

  query = '';
  tagFilter = '';
  pagedResult: PagedResult<PostList> | null = null;
  loading = true;

  ngOnInit(): void {
    this.seoService.setMetaTags('Search Articles | TechPulse Blog', 'Search technical blog posts across categories, tags, and content keywords.');

    this.route.queryParams.subscribe(params => {
      this.query = params['q'] || '';
      this.tagFilter = params['tag'] || '';
      this.executeSearch();
    });
  }

  executeSearch(): void {
    this.loading = true;
    this.postService.getPosts(1, 12, undefined, this.tagFilter || undefined, this.query || undefined).subscribe({
      next: (res) => {
        this.pagedResult = res;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  onSearchSubmit(event: Event): void {
    event.preventDefault();
    this.executeSearch();
  }
}
