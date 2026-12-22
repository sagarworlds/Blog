import { Component, OnInit, OnDestroy, AfterViewChecked, ElementRef, ViewChild, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import hljs from 'highlight.js/lib/core';
import csharp from 'highlight.js/lib/languages/csharp';
import typescript from 'highlight.js/lib/languages/typescript';
import javascript from 'highlight.js/lib/languages/javascript';
import sql from 'highlight.js/lib/languages/sql';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import bash from 'highlight.js/lib/languages/bash';
import python from 'highlight.js/lib/languages/python';
import yaml from 'highlight.js/lib/languages/yaml';

hljs.registerLanguage('csharp', csharp);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('json', json);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('python', python);
hljs.registerLanguage('yaml', yaml);
import { PostService } from '../../core/services/post.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { PostDetail, PostList, CreateCommentRequest } from '../../core/models/blog.models';
import { PostCardComponent } from '../../shared/components/post-card/post-card.component';
import { environment } from '../../../environments/environment';

interface TocItem {
  id: string;
  text: string;
  level: number;
}

@Component({
  selector: 'app-post-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PostCardComponent],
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
              <a [routerLink]="['/category', post.categorySlug]">{{ post.categoryName }}</a>
            </div>

            <div class="header-badges">
              <a [routerLink]="['/category', post.categorySlug]" class="badge badge-primary">{{ post.categoryName }}</a>
              @if (!post.isPublished) {
                <span class="badge draft-pill"><i class="ri-draft-line"></i> Draft Preview</span>
              }
            </div>
            <h1 class="article-title">{{ post.title }}</h1>
            <p class="article-summary">{{ post.summary }}</p>

            <div class="article-author-bar">
              <div class="author-avatar-group">
                <img [src]="authorAvatar()" [alt]="post.authorName" />
                <div>
                  <span class="author-name">{{ post.authorName }}</span>
                  <span class="author-role">Senior Tech Author</span>
                </div>
              </div>

              <div class="article-meta-info">
                <span><i class="ri-calendar-event-line"></i> {{ (post.publishedAt || post.createdAt) | date:'mediumDate' }}</span>
                <span>&bull;</span>
                <span><i class="ri-time-line"></i> {{ post.readingTimeMinutes }} min read</span>
                <span>&bull;</span>
                <span><i class="ri-eye-line"></i> {{ post.viewCount }} views</span>
              </div>
            </div>
          </div>
        </header>

        <!-- Cover Image -->
        @if (post.coverImage) {
          <div class="container">
            <div class="cover-image-box">
              <img [src]="mediaUrl(post.coverImage)" [alt]="post.title" />
            </div>
          </div>
        }

        <!-- Article Body + Optional TOC -->
        <div class="container article-layout" [class.has-toc]="tocItems.length > 0">
          @if (tocItems.length > 0) {
            <aside class="toc-sidebar">
              <div class="toc-card glass-card">
                <h3><i class="ri-list-unordered"></i> On This Page</h3>
                <ul>
                  @for (item of tocItems; track item.id) {
                    <li [class.toc-h3]="item.level === 3">
                      <a href="javascript:void(0)" (click)="scrollToHeading(item.id)">{{ item.text }}</a>
                    </li>
                  }
                </ul>
              </div>
            </aside>
          }

          <div class="article-body-container">
            <div #articleContentEl class="article-content" [innerHTML]="post.content"></div>

            <!-- Share Bar -->
            <div class="share-bar glass-card">
              <span class="share-label"><i class="ri-share-forward-line"></i> Share this article</span>
              <div class="share-buttons">
                <button (click)="copyLink()" type="button" class="btn btn-secondary btn-sm">
                  <i class="ri-link"></i> Copy Link
                </button>
                <a [href]="twitterShareUrl()" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                  <i class="ri-twitter-x-fill"></i> Share
                </a>
                <a [href]="linkedinShareUrl()" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                  <i class="ri-linkedin-fill"></i> LinkedIn
                </a>
              </div>
            </div>

            <!-- Tags -->
            <div class="article-tags">
              <span class="tags-label"><i class="ri-price-tag-3-line"></i> Tags:</span>
              @if (post.tagDetails && post.tagDetails.length > 0) {
                @for (t of post.tagDetails; track t.slug) {
                  <a [routerLink]="['/search']" [queryParams]="{ tag: t.slug }" class="tag-badge">#{{ t.name }}</a>
                }
              } @else {
                @for (t of post.tags; track t) {
                  <a [routerLink]="['/search']" [queryParams]="{ tag: toSlug(t) }" class="tag-badge">#{{ t }}</a>
                }
              }
            </div>

            <!-- Author Bio Box -->
            <div class="author-bio-card glass-card">
              <img [src]="authorAvatar()" [alt]="post.authorName" class="bio-avatar" />
              <div>
                <h3>Written by {{ post.authorName }}</h3>
                <p>{{ post.authorBio || 'Specializing in enterprise .NET 10 Web APIs, Entity Framework Core query tuning, MS SQL database design, and Angular architecture.' }}</p>
              </div>
            </div>

            <!-- Related Posts -->
            @if (relatedPosts.length > 0) {
              <section class="related-section">
                <h2 class="comments-title"><i class="ri-sparkling-line"></i> Related Articles</h2>
                <div class="related-grid">
                  @for (rel of relatedPosts; track rel.id) {
                    <app-post-card [post]="rel"></app-post-card>
                  }
                </div>
              </section>
            }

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
                    <i class="ri-checkbox-circle-fill"></i> {{ commentFeedback }}
                  </div>
                }
                @if (commentError) {
                  <div class="alert alert-error">
                    <i class="ri-error-warning-fill"></i> {{ commentError }}
                  </div>
                }
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label">Your Name</label>
                    <input type="text" [(ngModel)]="newComment.authorName" name="name" required minlength="2" placeholder="John Doe" class="form-input" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Your Email</label>
                    <input type="email" [(ngModel)]="newComment.authorEmail" name="email" required placeholder="john@example.com" class="form-input" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Comment</label>
                  <textarea [(ngModel)]="newComment.content" name="content" rows="4" required minlength="2" placeholder="Share your thoughts or ask a question..." class="form-textarea"></textarea>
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
                        <div class="avatar-placeholder">{{ c.authorName.charAt(0).toUpperCase() }}</div>
                        <div>
                          <h4>{{ c.authorName }}</h4>
                          <span class="comment-date">{{ c.createdAt | date:'mediumDate' }}</span>
                        </div>
                      </div>
                    </div>
                    <p class="comment-text">{{ c.content }}</p>
                  </div>
                } @empty {
                  <p class="no-comments">No approved comments yet. Be the first to start the discussion!</p>
                }
              </div>
            </section>
          </div>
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
    .detail-loading { padding: 3rem 0; display: flex; flex-direction: column; gap: 1.5rem; }
    .skeleton-title { height: 120px; }
    .skeleton-banner { height: 360px; }
    .not-found { margin: 4rem auto; max-width: 600px; text-align: center; padding: 3rem; display: flex; flex-direction: column; gap: 1rem; align-items: center; }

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
    .breadcrumb a { color: var(--text-secondary); }
    .breadcrumb a:hover { color: var(--accent-primary); }
    .header-badges { display: flex; gap: 0.6rem; align-items: center; }
    .draft-pill { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.35); }
    .article-title { font-size: 2.8rem; margin: 1rem 0; line-height: 1.2; }
    .article-summary { font-size: 1.2rem; color: var(--text-secondary); line-height: 1.6; max-width: 850px; margin-bottom: 2rem; }
    .article-author-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--border-color);
    }
    .author-avatar-group { display: flex; align-items: center; gap: 0.8rem; }
    .author-avatar-group img { width: 46px; height: 46px; border-radius: 50%; object-fit: cover; border: 2px solid var(--accent-primary); }
    .author-name { display: block; font-weight: 700; font-size: 1rem; }
    .author-role { font-size: 0.8rem; color: var(--text-muted); }
    .article-meta-info { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; color: var(--text-muted); font-size: 0.88rem; }
    .cover-image-box { width: 100%; height: 460px; border-radius: var(--radius-lg); overflow: hidden; margin: 2rem 0 3rem; }
    .cover-image-box img { width: 100%; height: 100%; object-fit: cover; }

    .article-layout { display: grid; grid-template-columns: 1fr; gap: 2.5rem; }
    .article-layout.has-toc { grid-template-columns: 260px 1fr; }
    .toc-sidebar { position: relative; }
    .toc-card { position: sticky; top: 96px; padding: 1.25rem; }
    .toc-card h3 { font-size: 0.95rem; margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.4rem; }
    .toc-card ul { list-style: none; display: flex; flex-direction: column; gap: 0.5rem; }
    .toc-card a { font-size: 0.86rem; color: var(--text-secondary); line-height: 1.4; }
    .toc-card a:hover { color: var(--accent-primary); }
    .toc-h3 { padding-left: 0.9rem; }

    .article-body-container { max-width: 860px; width: 100%; margin: 0 auto; min-width: 0; }
    .article-content { font-size: 1.1rem; line-height: 1.8; color: var(--text-primary); margin-bottom: 2.5rem; overflow-wrap: break-word; }
    ::ng-deep .article-content p { margin-bottom: 1.25rem; }
    ::ng-deep .article-content h2, ::ng-deep .article-content h3 { margin: 2.25rem 0 1rem; scroll-margin-top: 90px; }
    ::ng-deep .article-content ul, ::ng-deep .article-content ol { margin: 0 0 1.5rem 1.5rem; }
    ::ng-deep .article-content li { margin-bottom: 0.45rem; }
    ::ng-deep .article-content img { max-width: 100%; height: auto; border-radius: var(--radius-sm); margin: 1.25rem 0; }
    ::ng-deep .article-content blockquote { border-left: 4px solid var(--accent-primary); padding: 0.5rem 1.25rem; color: var(--text-secondary); margin: 1.5rem 0; background: var(--bg-glass); }
    ::ng-deep .article-content pre { background: #0d1117; border: 1px solid var(--border-color); padding: 1.1rem 1.25rem; border-radius: var(--radius-md); overflow-x: auto; margin: 1.5rem 0; }
    ::ng-deep .article-content pre code { background: transparent; padding: 0; color: inherit; }
    ::ng-deep .article-content :not(pre) > code { background: var(--bg-input); padding: 0.15rem 0.4rem; border-radius: 4px; font-family: monospace; font-size: 0.9em; color: #38bdf8; }

    .share-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
      padding: 1rem 1.5rem;
      margin-bottom: 2rem;
    }
    .share-label { font-weight: 600; color: var(--text-secondary); font-size: 0.92rem; display: flex; align-items: center; gap: 0.4rem; }
    .share-buttons { display: flex; flex-wrap: wrap; gap: 0.6rem; }

    .article-tags {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 2.5rem;
      padding-bottom: 2rem;
      border-bottom: 1px solid var(--border-color);
    }
    .tags-label { font-weight: 600; color: var(--text-secondary); margin-right: 0.5rem; }
    .tag-badge { padding: 0.35rem 0.8rem; background: var(--bg-input); border: 1px solid var(--border-color); border-radius: var(--radius-sm); color: var(--accent-primary); font-size: 0.85rem; }
    .author-bio-card { display: flex; gap: 1.5rem; align-items: center; padding: 1.75rem; margin-bottom: 3rem; }
    .bio-avatar { width: 70px; height: 70px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
    .author-bio-card h3 { font-size: 1.15rem; margin-bottom: 0.4rem; }
    .author-bio-card p { font-size: 0.9rem; color: var(--text-secondary); line-height: 1.5; }

    .related-section { margin-bottom: 3.5rem; }
    .related-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 1.25rem; }

    .comments-section { margin-top: 2rem; }
    .comments-title { font-size: 1.5rem; margin-bottom: 1.5rem; display: flex; align-items: center; gap: 0.5rem; }
    .comment-form { padding: 2rem; margin-bottom: 2.5rem; }
    .comment-form h3 { margin-bottom: 1.25rem; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .alert-success {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #34d399;
      padding: 0.85rem 1rem;
      border-radius: var(--radius-sm);
      margin-bottom: 1.25rem;
      font-size: 0.9rem;
    }
    .alert-error {
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171;
      padding: 0.85rem 1rem;
      border-radius: var(--radius-sm);
      margin-bottom: 1.25rem;
      font-size: 0.9rem;
    }
    .comments-list { display: flex; flex-direction: column; gap: 1.25rem; }
    .comment-card { padding: 1.25rem; }
    .comment-author { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem; }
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
    .comment-author h4 { font-size: 0.95rem; }
    .comment-date { font-size: 0.78rem; color: var(--text-muted); }
    .comment-text { font-size: 0.95rem; color: var(--text-secondary); line-height: 1.5; }
    .no-comments { color: var(--text-muted); text-align: center; padding: 2rem 0; }

    @media (max-width: 960px) {
      .article-layout.has-toc { grid-template-columns: 1fr; }
      .toc-card { position: static; }
    }
    @media (max-width: 768px) {
      .article-title { font-size: 2rem; }
      .cover-image-box { height: 260px; }
      .form-row { grid-template-columns: 1fr; }
      .author-bio-card { flex-direction: column; text-align: center; }
    }
  `]
})
export class PostDetailComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('articleContentEl') articleContentEl?: ElementRef<HTMLElement>;

  private route = inject(ActivatedRoute);
  private postService = inject(PostService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);
  private platformId = inject(PLATFORM_ID);

  post: PostDetail | null = null;
  relatedPosts: PostList[] = [];
  tocItems: TocItem[] = [];
  loading = true;
  scrollProgress = 0;

  private enhancedPostId: number | null = null;

  newComment: CreateCommentRequest = {
    postId: 0,
    authorName: '',
    authorEmail: '',
    content: ''
  };
  submittingComment = false;
  commentSuccess = false;
  commentFeedback = '';
  commentError = '';

  private scrollListener = () => {
    const winScroll = document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    this.scrollProgress = height > 0 ? (winScroll / height) * 100 : 0;
  };

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('scroll', this.scrollListener);
    }

    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (slug) {
        this.loadPost(slug);
      }
    });
  }

  ngAfterViewChecked(): void {
    if (!isPlatformBrowser(this.platformId) || !this.post || !this.articleContentEl) return;
    if (this.enhancedPostId === this.post.id) return;

    this.enhancedPostId = this.post.id;
    const container = this.articleContentEl.nativeElement;

    // Build Table of Contents + anchor IDs
    const headings = Array.from(container.querySelectorAll('h2, h3'));
    const items: TocItem[] = [];
    headings.forEach((heading, index) => {
      const text = (heading.textContent || '').trim();
      if (!text) return;
      const slug = text.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-') || `section-${index + 1}`;
      const id = heading.id || `${slug}-${index + 1}`;
      heading.id = id;
      items.push({ id, text, level: heading.tagName === 'H3' ? 3 : 2 });
    });

    // Apply highlight.js syntax highlighting to code blocks
    container.querySelectorAll('pre code').forEach(block => {
      hljs.highlightElement(block as HTMLElement);
    });
    container.querySelectorAll('.ql-code-block-container').forEach(block => {
      if (block.querySelector('code')) return;
      const text = Array.from(block.querySelectorAll('.ql-code-block'))
        .map(line => line.textContent || '')
        .join('\n');
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = text;
      pre.appendChild(code);
      block.replaceWith(pre);
      hljs.highlightElement(code);
    });

    if (items.length > 0) {
      setTimeout(() => { this.tocItems = items; });
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('scroll', this.scrollListener);
    }
    this.seoService.removeJsonLd();
  }

  mediaUrl(path?: string | null): string {
    return this.seoService.resolveMediaUrl(path);
  }

  toSlug(value: string): string {
    return value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, '-').replace(/^-|-$/g, '');
  }

  authorAvatar(): string {
    return this.seoService.resolveMediaUrl(this.post?.authorAvatar) ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';
  }

  scrollToHeading(id: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  articleShareUrl(): string {
    return `${environment.siteUrl.replace(/\/$/, '')}/post/${this.post?.slug || ''}`;
  }

  twitterShareUrl(): string {
    const url = encodeURIComponent(this.articleShareUrl());
    const text = encodeURIComponent(this.post?.title || '');
    return `https://x.com/intent/tweet?url=${url}&text=${text}`;
  }

  linkedinShareUrl(): string {
    return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(this.articleShareUrl())}`;
  }

  copyLink(): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) return;
    navigator.clipboard.writeText(this.articleShareUrl()).then(() => {
      this.toastService.success('Article link copied to clipboard!');
    });
  }

  loadPost(slug: string): void {
    this.loading = true;
    this.tocItems = [];
    this.relatedPosts = [];
    this.enhancedPostId = null;

    this.postService.getPostBySlug(slug).subscribe({
      next: (data) => {
        this.post = data;
        this.newComment.postId = data.id;
        this.loading = false;

        const canonicalUrl = `/post/${data.slug}`;
        this.seoService.setMetaTags(
          data.metaTitle || data.title,
          data.metaDescription || data.summary,
          data.coverImage,
          canonicalUrl,
          'article'
        );

        this.seoService.setJsonLd({
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: data.title,
          description: data.metaDescription || data.summary,
          image: this.seoService.resolveMediaUrl(data.coverImage),
          datePublished: data.publishedAt || data.createdAt,
          dateModified: data.updatedAt || data.publishedAt || data.createdAt,
          author: {
            '@type': 'Person',
            name: data.authorName
          },
          publisher: {
            '@type': 'Organization',
            name: 'TechPulse'
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `${environment.siteUrl.replace(/\/$/, '')}${canonicalUrl}`
          }
        });

        this.postService.getRelatedPosts(data.slug, 3).subscribe({
          next: related => this.relatedPosts = related,
          error: () => {}
        });
      },
      error: () => {
        this.loading = false;
        this.post = null;
        this.seoService.removeJsonLd();
      }
    });
  }

  onSubmitComment(event: Event): void {
    event.preventDefault();
    this.commentError = '';
    this.commentSuccess = false;

    if (!this.post || !this.newComment.authorName.trim() || !this.newComment.authorEmail.includes('@') || !this.newComment.content.trim()) {
      this.commentError = 'Please complete all comment fields with a valid email.';
      return;
    }

    this.submittingComment = true;
    this.postService.addComment(this.post.id, this.newComment).subscribe({
      next: (comment) => {
        this.submittingComment = false;
        this.commentSuccess = true;
        if (comment.isApproved && this.post) {
          this.post.comments.unshift(comment);
          this.commentFeedback = 'Thank you! Your comment has been posted.';
        } else {
          this.commentFeedback = 'Thank you! Your comment has been submitted and is awaiting moderation.';
        }
        this.toastService.success(this.commentFeedback);
        this.newComment.authorName = '';
        this.newComment.authorEmail = '';
        this.newComment.content = '';
        setTimeout(() => this.commentSuccess = false, 6000);
      },
      error: (err) => {
        this.submittingComment = false;
        this.commentError = err.error?.message || 'Could not post comment. Please try again.';
        this.toastService.error(this.commentError);
      }
    });
  }
}
