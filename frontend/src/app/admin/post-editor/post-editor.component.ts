import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PostService } from '../../core/services/post.service';
import { CategoryService } from '../../core/services/category.service';
import { UploadService } from '../../core/services/upload.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { Category, CreatePostRequest, UpdatePostRequest } from '../../core/models/blog.models';

declare const Quill: any;

@Component({
  selector: 'app-post-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="editor-page">
      <header class="editor-header">
        <div>
          <h1>{{ isEditMode ? 'Edit Article' : 'Create New Article' }}</h1>
          <p>Draft or publish technical articles using Quill 2.0.3 Rich Text Editor with direct image uploads.</p>
        </div>
        <div class="header-actions">
          <a routerLink="/admin/posts" class="btn btn-secondary">Cancel</a>
          <button (click)="openPreviewModal()" type="button" class="btn btn-secondary preview-trigger-btn">
            <i class="ri-eye-line"></i> Preview Article
          </button>
          <button (click)="onSave(false)" [disabled]="saving" class="btn btn-secondary">
            Save Draft
          </button>
          <button (click)="onSave(true)" [disabled]="saving" class="btn btn-primary">
            <i class="ri-send-plane-line"></i> {{ isEditMode ? 'Update Post' : 'Publish Article' }}
          </button>
        </div>
      </header>

      @if (errorMessage) {
        <div class="alert alert-error"><i class="ri-error-warning-fill"></i> {{ errorMessage }}</div>
      }

      <div class="editor-grid">
        <!-- Main Content Column -->
        <div class="main-column">
          <!-- Article Title -->
          <div class="form-group glass-card title-card">
            <label class="form-label">Article Title</label>
            <input
              type="text"
              [(ngModel)]="post.title"
              (ngModelChange)="onTitleChange()"
              required
              placeholder="e.g. Building High-Performance Web APIs with .NET 10 & EF Core"
              class="form-input title-input"
            />
            <div class="slug-preview">
              <span>Slug: <code>/post/{{ slugPreview }}</code></span>
            </div>
          </div>

          <!-- Article Summary -->
          <div class="form-group glass-card">
            <label class="form-label">Summary / Excerpt</label>
            <textarea [(ngModel)]="post.summary" rows="3" placeholder="Brief 2-3 sentence overview shown in article cards and search previews (min 10 chars)..." class="form-textarea"></textarea>
          </div>

          <!-- Quill 2.0.3 Rich Text Editor -->
          <div class="form-group glass-card editor-card">
            <div class="editor-tabs">
              <button [class.active]="activeTab === 'edit'" (click)="setTab('edit')" type="button">
                <i class="ri-edit-2-line"></i> Rich Text Editor (Quill 2.0.3)
              </button>
              <button [class.active]="activeTab === 'preview'" (click)="setTab('preview')" type="button">
                <i class="ri-eye-line"></i> Inline Preview
              </button>
              <button [class.active]="activeTab === 'html'" (click)="setTab('html')" type="button">
                <i class="ri-code-s-slash-line"></i> Raw HTML
              </button>
            </div>

            <div [hidden]="activeTab !== 'edit'" class="quill-wrapper">
              <div #quillEditorElement class="quill-editor-container"></div>
            </div>

            @if (activeTab === 'preview') {
              <div class="preview-box article-content" [innerHTML]="post.content"></div>
            }

            @if (activeTab === 'html') {
              <textarea [(ngModel)]="post.content" (ngModelChange)="updateQuillFromHtml()" rows="18" placeholder="Write article content using HTML formatting..." class="form-textarea code-font"></textarea>
            }
          </div>
        </div>

        <!-- Sidebar Column -->
        <aside class="sidebar-column">
          <!-- Category & Tags -->
          <div class="widget glass-card">
            <h3 class="widget-title">Category & Tags</h3>

            <div class="form-group">
              <label class="form-label">Category</label>
              <select [(ngModel)]="post.categoryId" class="form-select">
                <option [ngValue]="0" disabled>Select Category</option>
                @for (c of categories; track c.id) {
                  <option [ngValue]="c.id">{{ c.name }}</option>
                }
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Tags (Comma Separated)</label>
              <input
                type="text"
                [(ngModel)]="tagsString"
                placeholder="dotnet-10, ef-core, angular"
                class="form-input"
              />
            </div>
          </div>

          <!-- Media Cover Image -->
          <div class="widget glass-card">
            <h3 class="widget-title">Featured Image</h3>
            <div class="form-group">
              <label class="form-label">Upload Image (JPG, PNG, WebP, GIF &le; 5MB)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                (change)="onCoverFileSelected($event)"
                [disabled]="uploadingCover"
                class="form-input file-input"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Or Cover Image URL</label>
              <input type="text" [(ngModel)]="post.coverImage" placeholder="https://images.unsplash.com/..." class="form-input" />
            </div>
            @if (post.coverImage) {
              <div class="image-preview">
                <img [src]="mediaUrl(post.coverImage)" alt="Cover Preview" />
              </div>
            }
          </div>

          <!-- SEO Control Panel -->
          <div class="widget glass-card">
            <h3 class="widget-title"><i class="ri-search-line"></i> SEO Meta Data</h3>

            <div class="form-group">
              <label class="form-label">Meta Title</label>
              <input type="text" [(ngModel)]="post.metaTitle" placeholder="Custom Browser Title" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Meta Description</label>
              <textarea [(ngModel)]="post.metaDescription" rows="3" placeholder="Search engine snippet description..." class="form-textarea"></textarea>
            </div>
          </div>

          <!-- Options -->
          <div class="widget glass-card">
            <h3 class="widget-title">Publish Options</h3>
            <label class="checkbox-label">
              <input type="checkbox" [(ngModel)]="post.isFeatured" />
              <span>Mark as Featured Article</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" [(ngModel)]="post.isPublished" />
              <span>Publish Immediately</span>
            </label>
          </div>
        </aside>
      </div>

      <!-- FULL ARTICLE PREVIEW MODAL OVERLAY -->
      @if (showPreviewModal) {
        <div class="preview-modal-overlay" (click)="closePreviewModal()">
          <div class="preview-modal-content glass-card animate-fade-in" (click)="$event.stopPropagation()">
            <div class="modal-topbar">
              <div class="modal-title-group">
                <span class="badge badge-primary"><i class="ri-eye-line"></i> Article Reader Preview</span>
                <h3>{{ post.title || 'Untitled Draft' }}</h3>
              </div>

              <div class="modal-actions">
                <button (click)="onSave(true)" [disabled]="saving" class="btn btn-primary btn-sm">
                  <i class="ri-send-plane-line"></i> Publish Now
                </button>
                <button (click)="closePreviewModal()" class="close-modal-btn" title="Close Preview">
                  <i class="ri-close-line"></i>
                </button>
              </div>
            </div>

            <div class="modal-body-scroll">
              <div class="preview-article-header">
                <span class="badge badge-primary">{{ getCategoryName(post.categoryId) }}</span>
                <h1 class="preview-title">{{ post.title || 'Article Title Preview' }}</h1>
                <p class="preview-summary">{{ post.summary || 'Summary preview...' }}</p>

                <div class="preview-meta">
                  <div class="author-info">
                    <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80" class="avatar" alt="Author" />
                    <div>
                      <strong>Author Preview</strong>
                      <span class="role">Author</span>
                    </div>
                  </div>
                  <div class="meta-stats">
                    <span><i class="ri-time-line"></i> {{ calculateReadingTime() }} min read</span>
                    <span>&bull;</span>
                    <span><i class="ri-calendar-event-line"></i> Preview Mode</span>
                  </div>
                </div>
              </div>

              @if (post.coverImage) {
                <div class="preview-cover-box">
                  <img [src]="mediaUrl(post.coverImage)" alt="Cover Preview" />
                </div>
              }

              <div class="article-content preview-body" [innerHTML]="post.content || '<p>No content written yet...</p>'"></div>

              @if (tagsString) {
                <div class="preview-tags">
                  <span class="tags-label"><i class="ri-price-tag-3-line"></i> Tags:</span>
                  @for (t of getTagsList(); track t) {
                    <span class="tag-badge">#{{ t }}</span>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .editor-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem; }
    .editor-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .editor-header p { color: var(--text-secondary); font-size: 0.9rem; }
    .header-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    .preview-trigger-btn { border-color: var(--accent-primary); color: var(--accent-primary); }

    .editor-grid { display: grid; grid-template-columns: 1fr 340px; gap: 2rem; }
    .title-card { padding: 1.5rem; }
    .title-input { font-size: 1.3rem; font-weight: 700; }
    .slug-preview { margin-top: 0.5rem; font-size: 0.85rem; color: var(--text-muted); }
    .slug-preview code { color: var(--accent-primary); }

    .editor-card { padding: 1.5rem; }
    .editor-tabs { display: flex; flex-wrap: wrap; gap: 0.5rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.75rem; margin-bottom: 1rem; }
    .editor-tabs button {
      background: none;
      border: none;
      color: var(--text-secondary);
      font-weight: 600;
      padding: 0.45rem 0.85rem;
      border-radius: var(--radius-sm);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
    }
    .editor-tabs button.active { background: var(--accent-primary); color: white; }

    .quill-wrapper { background: var(--bg-input); border-radius: var(--radius-sm); border: 1px solid var(--border-color); overflow: hidden; }
    .quill-editor-container { min-height: 380px; color: var(--text-primary); font-family: 'Inter', sans-serif; font-size: 1.05rem; }

    ::ng-deep .ql-toolbar.ql-snow { border: none !important; border-bottom: 1px solid var(--border-color) !important; background: var(--bg-card) !important; }
    ::ng-deep .ql-container.ql-snow { border: none !important; min-height: 380px; }
    ::ng-deep .ql-editor { min-height: 380px; font-size: 1.05rem; line-height: 1.7; }
    ::ng-deep .ql-snow .ql-stroke { stroke: var(--text-secondary) !important; }
    ::ng-deep .ql-snow .ql-fill { fill: var(--text-secondary) !important; }
    ::ng-deep .ql-snow .ql-picker { color: var(--text-secondary) !important; }

    .code-font { font-family: monospace; font-size: 0.95rem; line-height: 1.5; }
    .preview-box { min-height: 380px; padding: 1.5rem; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-primary); }

    .widget { padding: 1.5rem; margin-bottom: 1.5rem; }
    .widget-title { font-size: 1rem; margin-bottom: 1.25rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.5rem; }
    .file-input { padding: 0.55rem; font-size: 0.85rem; }
    .image-preview { width: 100%; height: 140px; border-radius: 8px; overflow: hidden; margin-top: 0.75rem; }
    .image-preview img { width: 100%; height: 100%; object-fit: cover; }
    .checkbox-label { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; margin-bottom: 0.75rem; cursor: pointer; }

    .alert-error {
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171;
      padding: 0.85rem 1rem;
      border-radius: var(--radius-sm);
      margin-bottom: 1.5rem;
    }

    .preview-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(8px);
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
    }
    .preview-modal-content {
      width: 100%;
      max-width: 900px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      background: var(--bg-primary);
      border-radius: var(--radius-lg);
      overflow: hidden;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.8);
    }
    .modal-topbar { display: flex; align-items: center; justify-content: space-between; padding: 1.25rem 2rem; background: var(--bg-card); border-bottom: 1px solid var(--border-color); }
    .modal-title-group h3 { font-size: 1.1rem; margin-top: 0.2rem; }
    .modal-actions { display: flex; align-items: center; gap: 1rem; }
    .close-modal-btn {
      width: 36px; height: 36px; border-radius: 50%;
      border: 1px solid var(--border-color); background: var(--bg-input);
      color: var(--text-primary); font-size: 1.3rem; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
    }
    .modal-body-scroll { padding: 2.5rem; overflow-y: auto; flex: 1; }
    .preview-title { font-size: 2.4rem; margin: 0.75rem 0; line-height: 1.25; }
    .preview-summary { font-size: 1.1rem; color: var(--text-secondary); margin-bottom: 1.5rem; line-height: 1.6; }
    .preview-meta { display: flex; align-items: center; justify-content: space-between; padding-bottom: 1.5rem; border-bottom: 1px solid var(--border-color); margin-bottom: 2rem; }
    .author-info { display: flex; align-items: center; gap: 0.75rem; }
    .author-info .avatar { width: 42px; height: 42px; border-radius: 50%; object-fit: cover; }
    .author-info .role { display: block; font-size: 0.78rem; color: var(--text-muted); }
    .meta-stats { color: var(--text-muted); font-size: 0.88rem; display: flex; gap: 0.5rem; }
    .preview-cover-box { width: 100%; height: 360px; border-radius: var(--radius-md); overflow: hidden; margin-bottom: 2rem; }
    .preview-cover-box img { width: 100%; height: 100%; object-fit: cover; }
    .preview-body { font-size: 1.1rem; line-height: 1.8; color: var(--text-primary); margin-bottom: 2rem; }
    .preview-tags { display: flex; align-items: center; gap: 0.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); }
    .tags-label { font-weight: 600; color: var(--text-secondary); }
    .tag-badge { padding: 0.3rem 0.75rem; background: var(--bg-input); border-radius: var(--radius-sm); color: var(--accent-primary); font-size: 0.85rem; }

    @media (max-width: 900px) {
      .editor-grid { grid-template-columns: 1fr; }
      .preview-modal-overlay { padding: 1rem; }
    }
  `]
})
export class PostEditorComponent implements OnInit, AfterViewInit {
  @ViewChild('quillEditorElement') quillEditorElement!: ElementRef;

  private postService = inject(PostService);
  private categoryService = inject(CategoryService);
  private uploadService = inject(UploadService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  isEditMode = false;
  postId: number | null = null;
  quillInstance: any = null;
  showPreviewModal = false;

  post: CreatePostRequest = {
    title: '',
    summary: '',
    content: '',
    coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
    isPublished: true,
    isFeatured: false,
    metaTitle: '',
    metaDescription: '',
    categoryId: 1,
    tags: []
  };

  tagsString = '';
  slugPreview = '';
  categories: Category[] = [];
  activeTab: 'edit' | 'preview' | 'html' = 'edit';
  saving = false;
  uploadingCover = false;
  errorMessage = '';

  ngOnInit(): void {
    this.categoryService.getCategories().subscribe({
      next: res => {
        this.categories = res;
        if (res.length > 0 && !this.isEditMode) {
          this.post.categoryId = res[0].id;
        }
      },
      error: () => this.toastService.error('Could not load categories.')
    });

    this.route.paramMap.subscribe(params => {
      const idStr = params.get('id');
      if (idStr) {
        this.isEditMode = true;
        this.postId = parseInt(idStr, 10);
        this.loadPostData(this.postId);
      }
    });
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.initQuill();
    }
  }

  mediaUrl(path: string): string {
    return this.seoService.resolveMediaUrl(path);
  }

  private initQuill(): void {
    if (typeof Quill === 'undefined' || !this.quillEditorElement) return;

    const toolbarOptions = [
      [{ header: [1, 2, 3, 4, 5, 6, false] }],
      [{ font: [] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ color: [] }, { background: [] }],
      [{ script: 'sub' }, { script: 'super' }],
      ['blockquote', 'code-block'],
      [{ list: 'ordered' }, { list: 'bullet' }, { list: 'check' }],
      [{ indent: '-1' }, { indent: '+1' }],
      [{ align: [] }],
      ['link', 'image'],
      ['clean']
    ];

    this.quillInstance = new Quill(this.quillEditorElement.nativeElement, {
      modules: {
        toolbar: {
          container: toolbarOptions,
          handlers: {
            image: () => this.handleQuillImageUpload()
          }
        }
      },
      placeholder: 'Compose rich blog article content using Quill 2.0.3...',
      theme: 'snow'
    });

    if (this.post.content) {
      this.quillInstance.root.innerHTML = this.post.content;
    }

    this.quillInstance.on('text-change', () => {
      this.post.content = this.quillInstance.root.innerHTML;
    });
  }

  private handleQuillImageUpload(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp,image/gif';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;

      this.uploadService.uploadImage(file).subscribe({
        next: (res) => {
          const range = this.quillInstance.getSelection(true);
          this.quillInstance.insertEmbed(range.index, 'image', this.seoService.resolveMediaUrl(res.url));
          this.toastService.success('Image uploaded and inserted.');
        },
        error: (err) => {
          this.toastService.error(err.error?.message || 'Image upload failed.');
        }
      });
    };
    input.click();
  }

  onCoverFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadingCover = true;
    this.uploadService.uploadImage(file).subscribe({
      next: (res) => {
        this.uploadingCover = false;
        this.post.coverImage = res.url;
        this.toastService.success('Cover image uploaded.');
      },
      error: (err) => {
        this.uploadingCover = false;
        this.toastService.error(err.error?.message || 'Cover image upload failed.');
      }
    });
  }

  openPreviewModal(): void {
    if (this.quillInstance) {
      this.post.content = this.quillInstance.root.innerHTML;
    }
    this.showPreviewModal = true;
  }

  closePreviewModal(): void {
    this.showPreviewModal = false;
  }

  getCategoryName(id: number): string {
    return this.categories.find(c => c.id === id)?.name || 'Category';
  }

  getTagsList(): string[] {
    return this.tagsString.split(',').map(t => t.trim()).filter(t => t.length > 0);
  }

  calculateReadingTime(): number {
    if (!this.post.content) return 1;
    const plain = this.post.content.replace(/<[^>]*>/g, ' ').trim();
    if (!plain) return 1;
    return Math.max(1, Math.ceil(plain.split(/\s+/).length / 200));
  }

  setTab(tab: 'edit' | 'preview' | 'html'): void {
    this.activeTab = tab;
    if (tab === 'edit' && this.quillInstance) {
      this.quillInstance.root.innerHTML = this.post.content || '';
    }
  }

  updateQuillFromHtml(): void {
    if (this.quillInstance) {
      this.quillInstance.root.innerHTML = this.post.content || '';
    }
  }

  loadPostData(id: number): void {
    this.postService.getPostById(id).subscribe({
      next: data => {
        this.post = {
          title: data.title,
          summary: data.summary,
          content: data.content,
          coverImage: data.coverImage,
          isPublished: data.isPublished,
          isFeatured: data.isFeatured,
          metaTitle: data.metaTitle || '',
          metaDescription: data.metaDescription || '',
          categoryId: data.categoryId,
          tags: data.tags
        };
        this.tagsString = data.tags.join(', ');
        this.onTitleChange();

        if (this.quillInstance) {
          this.quillInstance.root.innerHTML = data.content;
        }
      },
      error: () => {
        this.toastService.error('Could not load article for editing.');
        this.router.navigate(['/admin/posts']);
      }
    });
  }

  onTitleChange(): void {
    this.slugPreview = this.post.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/[\s-]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  onSave(publish: boolean): void {
    this.errorMessage = '';
    if (this.quillInstance) {
      this.post.content = this.quillInstance.root.innerHTML;
    }

    if (this.post.title.trim().length < 3 || this.post.summary.trim().length < 10 || this.post.content.trim().length < 10) {
      this.errorMessage = 'Please provide a title (min 3 chars), summary (min 10 chars), and article content (min 10 chars).';
      return;
    }

    this.saving = true;
    this.post.isPublished = publish;
    this.post.tags = this.getTagsList();

    if (this.isEditMode && this.postId) {
      const updateReq: UpdatePostRequest = { ...this.post, id: this.postId };
      this.postService.updatePost(this.postId, updateReq).subscribe({
        next: () => {
          this.saving = false;
          this.showPreviewModal = false;
          this.toastService.success('Article updated successfully!');
          this.router.navigate(['/admin/posts']);
        },
        error: (err) => {
          this.saving = false;
          this.errorMessage = err.error?.message || 'Failed to update article.';
          this.toastService.error(this.errorMessage);
        }
      });
    } else {
      this.postService.createPost(this.post).subscribe({
        next: () => {
          this.saving = false;
          this.showPreviewModal = false;
          this.toastService.success(publish ? 'Article published!' : 'Draft saved!');
          this.router.navigate(['/admin/posts']);
        },
        error: (err) => {
          this.saving = false;
          this.errorMessage = err.error?.message || 'Failed to save article.';
          this.toastService.error(this.errorMessage);
        }
      });
    }
  }
}
