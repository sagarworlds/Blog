import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PostList } from '../../../core/models/blog.models';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <article class="glass-card post-card">
      <!-- Cover Image -->
      <div class="card-media">
        <img [src]="mediaUrl(post.coverImage)" [alt]="post.title" loading="lazy" />
        <a [routerLink]="['/category', post.categorySlug]" class="category-badge" [style.background-color]="post.categoryColor || '#6366f1'">
          {{ post.categoryName }}
        </a>
      </div>

      <!-- Content -->
      <div class="card-body">
        <div class="post-meta">
          <span><i class="ri-time-line"></i> {{ post.readingTimeMinutes }} min read</span>
          <span>&bull;</span>
          <span><i class="ri-eye-line"></i> {{ post.viewCount }} views</span>
        </div>

        <h3 class="post-title">
          <a [routerLink]="['/post', post.slug]">{{ post.title }}</a>
        </h3>

        <p class="post-summary">{{ post.summary }}</p>

        <!-- Tags & Author Footer -->
        <div class="card-footer">
          <div class="author-info">
            <i class="ri-user-3-line author-icon"></i>
            <span>{{ post.authorName }}</span>
          </div>

          <a [routerLink]="['/post', post.slug]" class="read-more-btn">
            Read <i class="ri-arrow-right-line"></i>
          </a>
        </div>
      </div>
    </article>
  `,
  styles: [`
    .post-card {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s ease;
    }
    .post-card:hover {
      transform: translateY(-6px);
    }
    .card-media {
      position: relative;
      width: 100%;
      height: 200px;
      overflow: hidden;
    }
    .card-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.5s ease;
    }
    .post-card:hover .card-media img {
      transform: scale(1.06);
    }
    .category-badge {
      position: absolute;
      top: 12px;
      left: 12px;
      padding: 0.25rem 0.75rem;
      border-radius: var(--radius-full);
      color: white;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      box-shadow: 0 4px 10px rgba(0,0,0,0.3);
    }
    .card-body {
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .post-meta {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.8rem;
      color: var(--text-muted);
      margin-bottom: 0.75rem;
    }
    .post-title {
      font-size: 1.2rem;
      margin-bottom: 0.75rem;
      line-height: 1.35;
    }
    .post-title a {
      color: var(--text-primary);
      transition: color 0.2s;
    }
    .post-title a:hover {
      color: var(--accent-primary);
    }
    .post-summary {
      color: var(--text-secondary);
      font-size: 0.9rem;
      line-height: 1.5;
      margin-bottom: 1.5rem;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      flex: 1;
    }
    .card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid var(--border-color);
      padding-top: 1rem;
    }
    .author-info {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.85rem;
      color: var(--text-secondary);
      font-weight: 500;
    }
    .author-icon {
      color: var(--accent-primary);
    }
    .read-more-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--accent-primary);
    }
    .read-more-btn:hover {
      text-decoration: underline;
    }
  `]
})
export class PostCardComponent {
  private seoService = inject(SeoService);

  @Input({ required: true }) post!: PostList;

  mediaUrl(path: string): string {
    return this.seoService.resolveMediaUrl(path) || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80';
  }
}
