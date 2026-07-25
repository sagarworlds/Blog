import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PostService } from '../../core/services/post.service';
import { SeoService } from '../../core/services/seo.service';
import { PostDetail, CreateCommentRequest } from '../../core/models/blog.models';

@Component({
  selector: 'app-post-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <!-- Top Reading Progress Indicator -->
    <div class="reading-progress-bar" [style.width.%]="scrollProgress"></div>

    @if (loading) {
      <div class="container detail-loading">
        <div class="skeleton-title glass-card"></div>
        <div class="skeleton-banner glass-card"></div>
      </div>
    } @else if (post) {
      <article class="article-wrapper">
        <!-- Header Hero -->
        <header class="article-header">
          <div class="container article-header-container">
            <div class="breadcrumb">
              <a routerLink="/">Home</a> <i class="ri-arrow-right-s-line"></i>
              <a [routerLink]="['/']" [queryParams]="{ category: post.categorySlug }">{{ post.categoryName }}</a>
            </div>

            <span class="badge badge-primary">{{ post.categoryName }}</span>
            <h1 class="article-title">{{ post.title }}</h1>
            <p class="article-summary">{{ post.summary }}</p>

            <div class="article-author-bar">
              <div class="author-avatar-group">
                <img [src]="post.authorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'" [alt]="post.authorName" />
                <div>
                  <span class="author-name">{{ post.authorName }}</span>
                  <span class="author-role">Senior Tech Author</span>
                </div>
              </div>

              <div class="article-meta-info">
                <span><i class="ri-calendar-event-line"></i> {{ post.publishedAt | date:'mediumDate' }}</span>
                <span>&bull;</span>
                <span><i class="ri-time-line"></i> {{ post.readingTimeMinutes }} min read</span>
                <span>&bull;</span>
                <span><i class="ri-eye-line"></i> {{ post.viewCount }} views</span>
              </div>
            </div>
          </div>
        </header>

        <!-- Cover Image -->
        <div class="container">
          <div class="cover-image-box">
            <img [src]="post.coverImage" [alt]="post.title" />
          </div>
        </div>

        <!-- Article Content Body -->
        <div class="container article-body-container">
          <div class="article-content" [innerHTML]="post.content"></div>

          <!-- Tags -->
          <div class="article-tags">
            <span class="tags-label"><i class="ri-price-tag-3-line"></i> Tags:</span>
            @for (t of post.tags; track t) {
              <a [routerLink]="['/search']" [queryParams]="{ tag: t }" class="tag-badge">#{{ t }}</a>
            }
          </div>

          <!-- Author Bio Box -->
          <div class="author-bio-card glass-card">
            <img [src]="post.authorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'" class="bio-avatar" />
            <div>
              <h3>Written by {{ post.authorName }}</h3>
              <p>Specializing in enterprise .NET 10 Web APIs, Entity Framework Core query tuning, MS SQL database design, and Angular signals architecture.</p>
            </div>
          </div>

          <!-- Comments Section -->
          <section class="comments-section">
            <h2 class="comments-title">
              <i class="ri-chat-3-line"></i> Reader Discussion ({{ post.comments.length }})
            </h2>

            <!-- Add Comment Form -->
            <form (submit)="onSubmitComment($event)" class="comment-form glass-card">
              <h3>Leave a Comment</h3>
              @if (commentSuccess) {
                <div class="alert alert-success">
                  <i class="ri-checkbox-circle-fill"></i> Thank you! Your comment has been posted.
                </div>
              }
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Your Name</label>
                  <input type="text" [(ngModel)]="newComment.authorName" name="name" required placeholder="John Doe" class="form-input" />
                </div>
                <div class="form-group">
                  <label class="form-label">Your Email</label>
                  <input type="email" [(ngModel)]="newComment.authorEmail" name="email" required placeholder="john@example.com" class="form-input" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Comment</label>
                <textarea [(ngModel)]="newComment.content" name="content" rows="4" required placeholder="Share your thoughts or ask a question..." class="form-textarea"></textarea>
              </div>
              <button type="submit" [disabled]="submittingComment" class="btn btn-primary">
                {{ submittingComment ? 'Submitting...' : 'Post Comment' }}
              </button>
            </form>

            <!-- Comments List -->
            <div class="comments-list">
              @for (c of post.comments; track c.id) {
                <div class="comment-card glass-card">
                  <div class="comment-header">
                    <div class="comment-author">
                      <div class="avatar-placeholder">{{ c.authorName.charAt(0) }}</div>
                      <div>
                        <h4>{{ c.authorName }}</h4>
                        <span class="comment-date">{{ c.createdAt | date:'mediumDate' }}</span>
                      </div>
                    </div>
                  </div>
                  <p class="comment-text">{{ c.content }}</p>
                </div>
              } @empty {
                <p class="no-comments">No comments yet. Be the first to start the discussion!</p>
              }
            </div>
          </section>
        </div>
      </article>
    } @else {
      <div class="container not-found glass-card">
        <h2>Article Not Found</h2>
        <p>The requested blog post could not be found or has been removed.</p>
        <a routerLink="/" class="btn btn-primary">Return Home</a>
      </div>
    }
  `,
  styles: [`
    .article-header {
      padding: 3rem 0 2rem;
      background: radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.12), transparent 70%);
    }
    .breadcrumb {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.85rem;
      color: var(--text-muted);
      margin-bottom: 1.5rem;
    }
    .breadcrumb a {
      color: var(--text-secondary);
    }
    .breadcrumb a:hover {
      color: var(--accent-primary);
    }
    .article-title {
      font-size: 2.8rem;
      margin: 1rem 0;
      line-height: 1.2;
    }
    .article-summary {
      font-size: 1.2rem;
      color: var(--text-secondary);
      line-height: 1.6;
      max-width: 850px;
      margin-bottom: 2rem;
    }
    .article-author-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--border-color);
    }
    .author-avatar-group {
      display: flex;
      align-items: center;
      gap: 0.8rem;
    }
    .author-avatar-group img {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid var(--accent-primary);
    }
    .author-name {
      display: block;
      font-weight: 700;
      font-size: 1rem;
    }
    .author-role {
      font-size: 0.8rem;
      color: var(--text-muted);
    }
    .article-meta-info {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      color: var(--text-muted);
      font-size: 0.88rem;
    }
    .cover-image-box {
      width: 100%;
      height: 460px;
      border-radius: var(--radius-lg);
      overflow: hidden;
      margin: 2rem 0 3rem;
    }
    .cover-image-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .article-body-container {
      max-width: 820px;
    }
    .article-content {
      font-size: 1.1rem;
      line-height: 1.8;
      color: var(--text-primary);
      margin-bottom: 3rem;
    }
    .article-content p {
      margin-bottom: 1.5rem;
    }
    .article-content h2, .article-content h3 {
      margin: 2.5rem 0 1rem;
      color: var(--text-primary);
    }
    .article-content ul, .article-content ol {
      margin: 0 0 1.5rem 1.5rem;
    }
    .article-content li {
      margin-bottom: 0.5rem;
    }
    .article-content code {
      background: var(--bg-input);
      padding: 0.2rem 0.4rem;
      border-radius: 4px;
      font-family: monospace;
      font-size: 0.9em;
      color: #38bdf8;
    }
    .article-content pre {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      padding: 1.25rem;
      border-radius: var(--radius-md);
      overflow-x: auto;
      margin-bottom: 1.5rem;
    }
    .article-tags {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 3rem;
      padding-bottom: 2rem;
      border-bottom: 1px solid var(--border-color);
    }
    .tags-label {
      font-weight: 600;
      color: var(--text-secondary);
      margin-right: 0.5rem;
    }
    .tag-badge {
      padding: 0.35rem 0.8rem;
      background: var(--bg-input);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      color: var(--accent-primary);
      font-size: 0.85rem;
    }
    .author-bio-card {
      display: flex;
      gap: 1.5rem;
      align-items: center;
      padding: 1.75rem;
      margin-bottom: 3.5rem;
    }
    .bio-avatar {
      width: 70px;
      height: 70px;
      border-radius: 50%;
      object-fit: cover;
    }
    .author-bio-card h3 {
      font-size: 1.15rem;
      margin-bottom: 0.4rem;
    }
    .author-bio-card p {
      font-size: 0.9rem;
      color: var(--text-secondary);
      line-height: 1.5;
    }
    .comments-section {
      margin-top: 3rem;
    }
    .comments-title {
      font-size: 1.5rem;
      margin-bottom: 1.75rem;
    }
    .comment-form {
      padding: 2rem;
      margin-bottom: 2.5rem;
    }
    .comment-form h3 {
      margin-bottom: 1.25rem;
    }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }
    .alert-success {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #34d399;
      padding: 0.85rem 1rem;
      border-radius: var(--radius-sm);
      margin-bottom: 1.25rem;
      font-size: 0.9rem;
    }
    .comments-list {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .comment-card {
      padding: 1.25rem;
    }
    .comment-author {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }
    .avatar-placeholder {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: var(--accent-gradient);
      color: white;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .comment-author h4 {
      font-size: 0.95rem;
    }
    .comment-date {
      font-size: 0.78rem;
      color: var(--text-muted);
    }
    .comment-text {
      font-size: 0.95rem;
      color: var(--text-secondary);
      line-height: 1.5;
    }
    .no-comments {
      color: var(--text-muted);
      text-align: center;
      padding: 2rem 0;
    }
    @media (max-width: 768px) {
      .article-title { font-size: 2rem; }
      .cover-image-box { height: 260px; }
      .form-row { grid-template-columns: 1fr; }
    }
  `]
})
export class PostDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private postService = inject(PostService);
  private seoService = inject(SeoService);

  post: PostDetail | null = null;
  loading = true;
  scrollProgress = 0;

  newComment: CreateCommentRequest = {
    postId: 0,
    authorName: '',
    authorEmail: '',
    content: ''
  };
  submittingComment = false;
  commentSuccess = false;

  private scrollListener = () => {
    const winScroll = document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    this.scrollProgress = height > 0 ? (winScroll / height) * 100 : 0;
  };

  ngOnInit(): void {
    window.addEventListener('scroll', this.scrollListener);

    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (slug) {
        this.loadPost(slug);
      }
    });
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.scrollListener);
  }

  loadPost(slug: string): void {
    this.loading = true;
    this.postService.getPostBySlug(slug).subscribe({
      next: (data) => {
        this.post = data;
        this.newComment.postId = data.id;
        this.loading = false;

        // Set Dynamic SEO Tags per Post
        this.seoService.setMetaTags(
          data.metaTitle || data.title,
          data.metaDescription || data.summary,
          data.coverImage
        );
      },
      error: () => {
        this.loading = false;
        this.post = null;
      }
    });
  }

  onSubmitComment(event: Event): void {
    event.preventDefault();
    if (!this.post || !this.newComment.authorName || !this.newComment.content) return;

    this.submittingComment = true;
    this.postService.addComment(this.post.id, this.newComment).subscribe({
      next: (comment) => {
        this.submittingComment = false;
        this.commentSuccess = true;
        if (this.post) {
          this.post.comments.unshift(comment);
        }
        this.newComment.authorName = '';
        this.newComment.authorEmail = '';
        this.newComment.content = '';
        setTimeout(() => this.commentSuccess = false, 5000);
      },
      error: () => {
        this.submittingComment = false;
      }
    });
  }
}
