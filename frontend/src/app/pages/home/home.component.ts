import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { combineLatest } from 'rxjs';
import { PostService } from '../../core/services/post.service';
import { CategoryService } from '../../core/services/category.service';
import { NewsletterService } from '../../core/services/newsletter.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { PostList, Category, Tag, PagedResult } from '../../core/models/blog.models';
import { PostCardComponent } from '../../shared/components/post-card/post-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PostCardComponent],
  template: `
    <!-- Hero Banner -->
    <section class="hero-section">
      <div class="container hero-container">
        <div class="hero-badge">
          <i class="ri-sparkling-fill"></i> Enterprise Technical Insights
        </div>
        <h1 class="hero-title">
          Architecting the Future with <span class="gradient-text">.NET 10 & Angular</span>
        </h1>
        <p class="hero-subtitle">
          Deep dives into modern C#, Entity Framework Core 10 performance, MS SQL database design, and reactive Angular architecture.
        </p>

        <!-- Quick Filter Category Pills -->
        <div class="category-pills">
          <button
            [class.active]="selectedCategory === null"
            (click)="filterByCategory(null)"
            class="pill-btn"
          >
            All Posts
          </button>
          @for (cat of categories; track cat.id) {
            <button
              [class.active]="selectedCategory === cat.slug"
              (click)="filterByCategory(cat.slug)"
              class="pill-btn"
            >
              <i [class]="'ri-' + cat.icon + '-line'"></i> {{ cat.name }} ({{ cat.postCount }})
            </button>
          }
        </div>
      </div>
    </section>

    <!-- Main Content Area -->
    <div class="container main-content-layout">
      <!-- Posts Feed Grid -->
      <main class="posts-feed">
        @if (featuredPosts.length > 0 && selectedCategory === null && page === 1 && sortBy === 'newest') {
          <div class="featured-section">
            <h2 class="section-title"><i class="ri-fire-fill fire-icon"></i> Featured Spotlight</h2>
            <div
              class="featured-banner glass-card"
              [style.background-image]="'linear-gradient(to top, rgba(11,15,25,0.95), rgba(11,15,25,0.4)), url(' + mediaUrl(featuredPosts[0].coverImage) + ')'"
            >
              <div class="featured-content">
                <a [routerLink]="['/category', featuredPosts[0].categorySlug]" class="badge badge-primary">
                  {{ featuredPosts[0].categoryName }}
                </a>
                <h2><a [routerLink]="['/post', featuredPosts[0].slug]">{{ featuredPosts[0].title }}</a></h2>
                <p>{{ featuredPosts[0].summary }}</p>
                <div class="featured-meta">
                  <span>By {{ featuredPosts[0].authorName }}</span>
                  <span>&bull;</span>
                  <span>{{ featuredPosts[0].readingTimeMinutes }} min read</span>
                  <span>&bull;</span>
                  <span>{{ featuredPosts[0].viewCount }} views</span>
                </div>
              </div>
            </div>
          </div>
        }

        <div class="feed-header">
          <h2 class="section-title" style="margin-bottom: 0;">
            @if (selectedCategory) {
              Category: {{ selectedCategoryName }}
            } @else {
              Latest Articles
            }
          </h2>
          <div class="feed-controls">
            @if (pagedResult) {
              <span class="posts-count">Showing {{ pagedResult.items.length }} of {{ pagedResult.totalItems }}</span>
            }
            <select [(ngModel)]="sortBy" (ngModelChange)="onSortChange()" class="form-select sort-select" aria-label="Sort articles">
              <option value="newest">Newest</option>
              <option value="views">Most Viewed</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </div>

        @if (loading) {
          <div class="loading-grid">
            @for (i of [1,2,3,4,5,6]; track i) {
              <div class="skeleton-card glass-card"></div>
            }
          </div>
        } @else if (pagedResult && pagedResult.items.length > 0) {
          <div class="posts-grid">
            @for (post of pagedResult.items; track post.id) {
              <app-post-card [post]="post"></app-post-card>
            }
          </div>

          <!-- Pagination -->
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
          <div class="empty-state glass-card">
            <i class="ri-article-line empty-icon"></i>
            <h3>No Articles Found</h3>
            <p>We couldn't find any articles matching your selection.</p>
            <button (click)="filterByCategory(null)" class="btn btn-primary btn-sm">Clear Filters</button>
          </div>
        }
      </main>

      <!-- Sidebar -->
      <aside class="sidebar">
        <!-- Search Widget -->
        <div class="widget glass-card">
          <h3 class="widget-title"><i class="ri-search-2-line"></i> Search Blog</h3>
          <div class="sidebar-search">
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (keyup.enter)="onSidebarSearch()"
              placeholder="Type keywords..."
              class="form-input"
            />
            <button (click)="onSidebarSearch()" class="btn btn-primary search-btn" aria-label="Search">
              <i class="ri-search-line"></i>
            </button>
          </div>
        </div>

        <!-- Tags Cloud -->
        <div class="widget glass-card">
          <h3 class="widget-title"><i class="ri-price-tag-3-line"></i> Popular Tags</h3>
          <div class="tag-cloud">
            @for (t of tags; track t.id) {
              <a [routerLink]="['/search']" [queryParams]="{ tag: t.slug }" class="tag-pill">
                #{{ t.name }} <span class="tag-count">({{ t.postCount }})</span>
              </a>
            }
          </div>
        </div>

        <!-- Newsletter Card -->
        <div class="widget glass-card newsletter-widget">
          <div class="widget-header">
            <i class="ri-mail-send-line newsletter-icon"></i>
            <h3>Join 10,000+ Developers</h3>
          </div>
          <p>Get bi-weekly technical deep dives into .NET 10, EF Core, MS SQL, and Angular right in your inbox.</p>
          <form (submit)="onSubscribe($event)" class="newsletter-form">
            <input
              type="email"
              [(ngModel)]="newsletterEmail"
              name="newsletterEmail"
              required
              placeholder="Enter your email"
              class="form-input"
            />
            <button
              type="submit"
              [disabled]="subscribing"
              class="btn btn-primary"
              style="width: 100%; margin-top: 0.6rem;"
            >
              {{ subscribing ? 'Subscribing...' : 'Subscribe Free' }}
            </button>
            @if (newsletterFeedback) {
              <p class="newsletter-feedback" [class.error]="newsletterError">{{ newsletterFeedback }}</p>
            }
          </form>
        </div>
      </aside>
    </div>
  `,
  styles: [`
    .hero-section {
      padding: 4rem 0 3rem;
      text-align: center;
      background: radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.15), transparent 70%);
      margin-bottom: 2rem;
    }
    .hero-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.35rem 1rem;
      border-radius: var(--radius-full);
      background: rgba(99, 102, 241, 0.1);
      border: 1px solid rgba(99, 102, 241, 0.3);
      color: var(--accent-primary);
      font-size: 0.85rem;
      font-weight: 600;
      margin-bottom: 1.25rem;
    }
    .hero-title {
      font-size: 3rem;
      max-width: 900px;
      margin: 0 auto 1rem;
      letter-spacing: -0.02em;
    }
    .hero-subtitle {
      font-size: 1.15rem;
      color: var(--text-secondary);
      max-width: 680px;
      margin: 0 auto 2.5rem;
      line-height: 1.6;
    }
    .category-pills {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
    }
    .pill-btn {
      padding: 0.6rem 1.2rem;
      border-radius: var(--radius-full);
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      color: var(--text-secondary);
      font-family: 'Outfit', sans-serif;
      font-weight: 600;
      font-size: 0.9rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      transition: all 0.2s;
    }
    .pill-btn:hover, .pill-btn.active {
      background: var(--accent-gradient);
      color: white;
      border-color: transparent;
      box-shadow: 0 4px 15px var(--accent-glow);
    }
    .main-content-layout {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: 2.5rem;
    }
    .section-title {
      font-size: 1.5rem;
      margin-bottom: 1.5rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .fire-icon { color: #f59e0b; }
    .featured-banner {
      height: 380px;
      background-size: cover;
      background-position: center;
      padding: 2.5rem;
      display: flex;
      align-items: flex-end;
      margin-bottom: 3rem;
      border-radius: var(--radius-lg);
    }
    .featured-content { max-width: 650px; }
    .featured-content h2 { font-size: 1.8rem; margin: 0.75rem 0; }
    .featured-content h2 a { color: white; }
    .featured-content p { color: #d1d5db; font-size: 0.95rem; margin-bottom: 1rem; line-height: 1.5; }
    .featured-meta { display: flex; flex-wrap: wrap; gap: 0.5rem; color: var(--text-muted); font-size: 0.85rem; }
    .feed-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .feed-controls {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .sort-select {
      width: auto;
      padding: 0.45rem 0.85rem;
      font-size: 0.85rem;
    }
    .posts-count { color: var(--text-muted); font-size: 0.85rem; }
    .posts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.75rem;
      margin-bottom: 2.5rem;
    }
    .loading-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.75rem;
    }
    .skeleton-card {
      height: 380px;
      animation: pulse 1.5s infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 0.6; }
      50% { opacity: 0.3; }
    }
    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1.5rem;
      margin-top: 2rem;
    }
    .page-indicator { font-size: 0.9rem; color: var(--text-secondary); font-weight: 500; }
    .empty-state { text-align: center; padding: 4rem 2rem; }
    .empty-icon { font-size: 3rem; color: var(--text-muted); margin-bottom: 1rem; }
    .sidebar { display: flex; flex-direction: column; gap: 2rem; }
    .widget { padding: 1.5rem; }
    .widget-title {
      font-size: 1.1rem;
      margin-bottom: 1.25rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 0.75rem;
    }
    .sidebar-search { display: flex; gap: 0.5rem; }
    .search-btn { padding: 0.85rem 1rem; }
    .tag-cloud { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .tag-pill {
      padding: 0.35rem 0.75rem;
      border-radius: var(--radius-sm);
      background: var(--bg-input);
      border: 1px solid var(--border-color);
      color: var(--text-secondary);
      font-size: 0.82rem;
      transition: all 0.2s;
    }
    .tag-pill:hover {
      background: var(--accent-primary);
      color: white;
      border-color: var(--accent-primary);
    }
    .newsletter-widget p { font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 1.25rem; line-height: 1.5; }
    .newsletter-icon { font-size: 2rem; color: var(--accent-primary); margin-bottom: 0.5rem; }
    .newsletter-feedback { margin-top: 0.75rem; font-size: 0.85rem; color: #34d399; }
    .newsletter-feedback.error { color: #f87171; }

    @media (max-width: 992px) {
      .main-content-layout { grid-template-columns: 1fr; }
      .hero-title { font-size: 2.2rem; }
    }
  `]
})
export class HomeComponent implements OnInit {
  private postService = inject(PostService);
  private categoryService = inject(CategoryService);
  private newsletterService = inject(NewsletterService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  pagedResult: PagedResult<PostList> | null = null;
  featuredPosts: PostList[] = [];
  categories: Category[] = [];
  tags: Tag[] = [];
  loading = true;

  page = 1;
  pageSize = 6;
  sortBy = 'newest';
  selectedCategory: string | null = null;
  selectedCategoryName = '';
  searchQuery = '';

  newsletterEmail = '';
  subscribing = false;
  newsletterFeedback = '';
  newsletterError = false;

  ngOnInit(): void {
    this.loadCategories();
    this.loadTags();
    this.loadFeatured();

    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, queryParams]) => {
      const routeCategory = params.get('slug') || queryParams.get('category');
      this.selectedCategory = routeCategory ? routeCategory.toLowerCase() : null;
      this.updateCategoryHeading();
      this.page = 1;
      this.loadPosts();
      this.updateSeo();
    });
  }

  mediaUrl(path: string): string {
    return this.seoService.resolveMediaUrl(path);
  }

  loadPosts(): void {
    this.loading = true;
    this.postService
      .getPosts(this.page, this.pageSize, this.selectedCategory || undefined, undefined, undefined, this.sortBy)
      .subscribe({
        next: (res) => {
          this.pagedResult = res;
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.toastService.error('Could not load articles. Please try again.');
        }
      });
  }

  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (res) => {
        this.categories = res;
        this.updateCategoryHeading();
        this.updateSeo();
      },
      error: () => {}
    });
  }

  loadTags(): void {
    this.postService.getTags().subscribe({
      next: (res) => this.tags = res,
      error: () => {}
    });
  }

  loadFeatured(): void {
    this.postService.getFeaturedPosts(3).subscribe({
      next: (res) => this.featuredPosts = res,
      error: () => {}
    });
  }

  filterByCategory(slug: string | null): void {
    if (slug) {
      this.router.navigate(['/category', slug]);
    } else {
      this.router.navigate(['/']);
    }
  }

  onSortChange(): void {
    this.page = 1;
    this.loadPosts();
  }

  changePage(newPage: number): void {
    this.page = newPage;
    this.loadPosts();
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 400, behavior: 'smooth' });
    }
  }

  onSidebarSearch(): void {
    if (this.searchQuery.trim()) {
      this.router.navigate(['/search'], { queryParams: { q: this.searchQuery.trim() } });
    }
  }

  onSubscribe(event: Event): void {
    event.preventDefault();
    const email = this.newsletterEmail.trim();
    if (!email || !email.includes('@')) {
      this.newsletterError = true;
      this.newsletterFeedback = 'Please enter a valid email address.';
      return;
    }

    this.subscribing = true;
    this.newsletterFeedback = '';
    this.newsletterError = false;

    this.newsletterService.subscribe(email).subscribe({
      next: (res) => {
        this.subscribing = false;
        this.newsletterFeedback = res.message;
        if (!res.alreadySubscribed) {
          this.newsletterEmail = '';
          this.toastService.success(res.message);
        } else {
          this.toastService.info(res.message);
        }
      },
      error: (err) => {
        this.subscribing = false;
        this.newsletterError = true;
        this.newsletterFeedback = err.error?.message || 'Subscription failed. Please try again.';
      }
    });
  }

  private updateCategoryHeading(): void {
    if (!this.selectedCategory) {
      this.selectedCategoryName = '';
      return;
    }
    const cat = this.categories.find(c => c.slug === this.selectedCategory);
    this.selectedCategoryName = cat ? cat.name : this.selectedCategory;
  }

  private updateSeo(): void {
    this.seoService.removeJsonLd();
    if (this.selectedCategory) {
      const cat = this.categories.find(c => c.slug === this.selectedCategory);
      this.seoService.setMetaTags(
        cat ? `${cat.name} Articles` : `Category: ${this.selectedCategory}`,
        cat?.description || `Browse all technical articles in ${this.selectedCategoryName}.`,
        undefined,
        `/category/${this.selectedCategory}`,
        'website'
      );
    } else {
      this.seoService.setMetaTags(
        'Modern .NET 10, EF Core & Angular Developer Blog',
        'Discover top-tier articles on .NET 10 Web APIs, Entity Framework Core, MS SQL Server, Angular Signals, and Clean Architecture.',
        undefined,
        '/',
        'website'
      );
    }
  }
}
