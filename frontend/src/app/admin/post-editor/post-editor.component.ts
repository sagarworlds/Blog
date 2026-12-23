import { Component, OnInit, AfterViewInit, OnDestroy, ViewChild, ElementRef, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PostService } from '../../core/services/post.service';
import { CategoryService } from '../../core/services/category.service';
import { UploadService } from '../../core/services/upload.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Category, CreatePostRequest, PostRevision, UpdatePostRequest } from '../../core/models/blog.models';

interface LocalDraftSnapshot {
  savedAt: string;
  post: CreatePostRequest;
  tagsString: string;
  scheduledAtInput: string;
  changeNote: string;
}

@Component({
  selector: 'app-post-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="editor-page">
      <header class="editor-header">
        <div>
          <h1>{{ isEditMode ? 'Edit Article' : 'Create New Article' }}</h1>
          <p>
            Draft, schedule, or publish technical articles with self-hosted Quill 2.0.3 and automatic local drafts.
            @if (lastAutoSavedAt) {
              <span class="autosave-indicator"><i class="ri-save-3-line"></i> Saved locally {{ lastAutoSavedAt | date:'shortTime' }}</span>
            }
          </p>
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
            <i [class]="isFutureSchedule() ? 'ri-calendar-schedule-line' : 'ri-send-plane-line'"></i>
            {{ isFutureSchedule() ? 'Schedule Post' : (isEditMode ? 'Update Post' : 'Publish Article') }}
          </button>
        </div>
      </header>

      @if (pendingDraft) {
        <div class="draft-banner glass-card">
          <div>
            <i class="ri-history-line"></i>
            <strong>Unsaved local draft found</strong>
            <span class="draft-meta">from {{ pendingDraft.savedAt | date:'medium' }}</span>
          </div>
          <div class="draft-actions">
            <button type="button" (click)="restorePendingDraft()" class="btn btn-primary btn-sm">Restore Draft</button>
            <button type="button" (click)="discardPendingDraft()" class="btn btn-secondary btn-sm">Discard</button>
          </div>
        </div>
      }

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
              (ngModelChange)="onTitleChange(); scheduleAutoSave()"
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
            <textarea
              [(ngModel)]="post.summary"
              (ngModelChange)="scheduleAutoSave()"
              rows="3"
              placeholder="Brief 2-3 sentence overview shown in article cards and search previews (min 10 chars)..."
              class="form-textarea"
            ></textarea>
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
              <textarea
                [(ngModel)]="post.content"
                (ngModelChange)="updateQuillFromHtml(); scheduleAutoSave()"
                rows="18"
                placeholder="Write article content using HTML formatting..."
                class="form-textarea code-font"
              ></textarea>
            }
          </div>
        </div>

        <!-- Sidebar Column -->
        <aside class="sidebar-column">
          <!-- Category & Tags -->
          <div class="widget glass-card">
            <h3 class="widget-title">Category &amp; Tags</h3>

            <div class="form-group">
              <label class="form-label">Category</label>
              <select [(ngModel)]="post.categoryId" (ngModelChange)="scheduleAutoSave()" class="form-select">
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
                (ngModelChange)="scheduleAutoSave()"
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
              <input
                type="text"
                [(ngModel)]="post.coverImage"
                (ngModelChange)="scheduleAutoSave()"
                placeholder="https://images.unsplash.com/..."
                class="form-input"
              />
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
              <input
                type="text"
                [(ngModel)]="post.metaTitle"
                (ngModelChange)="scheduleAutoSave()"
                placeholder="Custom Browser Title"
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Meta Description</label>
              <textarea
                [(ngModel)]="post.metaDescription"
                (ngModelChange)="scheduleAutoSave()"
                rows="3"
                placeholder="Search engine snippet description..."
                class="form-textarea"
              ></textarea>
            </div>
          </div>

          <!-- Publish & Schedule Options -->
          <div class="widget glass-card">
            <h3 class="widget-title">Publish Options</h3>
            <label class="checkbox-label">
              <input type="checkbox" [(ngModel)]="post.isFeatured" (ngModelChange)="scheduleAutoSave()" />
              <span>Mark as Featured Article</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" [(ngModel)]="post.isPublished" (ngModelChange)="scheduleAutoSave()" />
              <span>Published Status</span>
            </label>

            <div class="form-group schedule-group">
              <label class="form-label" for="scheduleAt">Schedule Publish Date (optional)</label>
              <div class="schedule-row">
                <input
                  id="scheduleAt"
                  type="datetime-local"
                  [(ngModel)]="scheduledAtInput"
                  (ngModelChange)="scheduleAutoSave()"
                  class="form-input"
                />
                @if (scheduledAtInput) {
                  <button type="button" (click)="clearSchedule()" class="btn btn-secondary btn-sm" title="Clear schedule">
                    <i class="ri-close-line"></i>
                  </button>
                }
              </div>
              @if (isFutureSchedule()) {
                <small class="schedule-hint">Hidden publicly until this date/time (stored as UTC).</small>
              }
            </div>

            @if (isEditMode) {
              <div class="form-group">
                <label class="form-label" for="changeNote">Revision Change Note</label>
                <input
                  id="changeNote"
                  type="text"
                  [(ngModel)]="changeNote"
                  (ngModelChange)="scheduleAutoSave()"
                  maxlength="200"
                  placeholder="e.g. Updated benchmarks section"
                  class="form-input"
                />
              </div>
            }
          </div>
        </aside>
      </div>

      <!-- Revision History Panel (Edit Mode) -->
      @if (isEditMode) {
        <section class="revisions-panel glass-card">
          <div class="revisions-header">
            <h3><i class="ri-git-branch-line"></i> Revision History</h3>
            <span class="revision-count">{{ revisions.length }} snapshot{{ revisions.length === 1 ? '' : 's' }}</span>
          </div>

          @if (loadingRevisions) {
            <p class="revisions-empty">Loading revision history...</p>
          } @else if (revisions.length === 0) {
            <p class="revisions-empty">No previous revisions yet. Snapshots are created automatically each time you save an update.</p>
          } @else {
            <div class="revision-list">
              @for (rev of revisions; track rev.id) {
                <div class="revision-item">
                  <div class="revision-info">
                    <strong>{{ rev.title }}</strong>
                    <div class="revision-meta">
                      <span><i class="ri-user-line"></i> {{ rev.editedByName }}</span>
                      <span><i class="ri-time-line"></i> {{ rev.createdAt | date:'medium' }}</span>
                      @if (rev.changeNote) {
                        <span class="change-note">&ldquo;{{ rev.changeNote }}&rdquo;</span>
                      }
                    </div>
                  </div>
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="restoringRevisionId === rev.id"
                    (click)="restoreRevision(rev)"
                  >
                    <i class="ri-arrow-go-back-line"></i>
                    {{ restoringRevisionId === rev.id ? 'Restoring...' : 'Restore' }}
                  </button>
                </div>
              }
            </div>
          }
        </section>
      }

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
                  <i [class]="isFutureSchedule() ? 'ri-calendar-schedule-line' : 'ri-send-plane-line'"></i>
                  {{ isFutureSchedule() ? 'Schedule Now' : 'Publish Now' }}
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
                    <span><i class="ri-calendar-event-line"></i> {{ isFutureSchedule() ? ('Scheduled: ' + (scheduledAtInput | date:'medium')) : 'Preview Mode' }}</span>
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
    .editor-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem; }
    .editor-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .editor-header p { color: var(--text-secondary); font-size: 0.9rem; display: flex; align-items: center; flex-wrap: wrap; gap: 0.6rem; }
    .autosave-indicator { color: #34d399; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.25rem; }
    .header-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    .preview-trigger-btn { border-color: var(--accent-primary); color: var(--accent-primary); }

    .draft-banner {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem;
      padding: 0.85rem 1.25rem; margin-bottom: 1.5rem;
      border-color: rgba(56, 189, 248, 0.45); background: rgba(56, 189, 248, 0.08);
    }
    .draft-banner > div:first-child { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
    .draft-meta { color: var(--text-secondary); }
    .draft-actions { display: flex; gap: 0.5rem; }

    .editor-grid { display: grid; grid-template-columns: 1fr 340px; gap: 2rem; }
    .title-card { padding: 1.5rem; }
    .title-input { font-size: 1.3rem; font-weight: 700; }
    .slug-preview { margin-top: 0.5rem; font-size: 0.85rem; color: var(--text-muted); }
    .slug-preview code { color: var(--accent-primary); }

    .editor-card { padding: 1.5rem; }
    .editor-tabs { display: flex; flex-wrap: wrap; gap: 0.5rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.75rem; margin-bottom: 1rem; }
    .editor-tabs button {
      background: none; border: none; color: var(--text-secondary); font-weight: 600;
      padding: 0.45rem 0.85rem; border-radius: var(--radius-sm); cursor: pointer;
      display: inline-flex; align-items: center; gap: 0.35rem;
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
    .schedule-group { margin-top: 0.75rem; }
    .schedule-row { display: flex; gap: 0.5rem; align-items: center; }
    .schedule-hint { display: block; margin-top: 0.35rem; color: #38bdf8; font-size: 0.78rem; }

    .revisions-panel { padding: 1.5rem; margin-top: 2rem; }
    .revisions-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; }
    .revision-count { font-size: 0.82rem; color: var(--text-muted); }
    .revisions-empty { color: var(--text-muted); font-size: 0.9rem; }
    .revision-list { display: flex; flex-direction: column; gap: 0.75rem; }
    .revision-item {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;
      padding: 0.85rem 1rem; border: 1px solid var(--border-color); border-radius: var(--radius-sm); background: var(--bg-input);
    }
    .revision-meta { display: flex; flex-wrap: wrap; gap: 0.85rem; font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.25rem; }
    .change-note { color: var(--accent-primary); font-style: italic; }

    .alert-error {
      background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171; padding: 0.85rem 1rem; border-radius: var(--radius-sm); margin-bottom: 1.5rem;
    }

    .preview-modal-overlay {
      position: fixed; inset: 0; background: rgba(0, 0, 0, 0.75); backdrop-filter: blur(8px);
      z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 2rem;
    }
    .preview-modal-content {
      width: 100%; max-width: 900px; max-height: 90vh; display: flex; flex-direction: column;
      background: var(--bg-primary); border-radius: var(--radius-lg); overflow: hidden; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.8);
    }
    .modal-topbar { display: flex; align-items: center; justify-content: space-between; padding: 1.25rem 2rem; background: var(--bg-card); border-bottom: 1px solid var(--border-color); }
    .modal-title-group h3 { font-size: 1.1rem; margin-top: 0.2rem; }
    .modal-actions { display: flex; align-items: center; gap: 1rem; }
    .close-modal-btn {
      width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--border-color);
      background: var(--bg-input); color: var(--text-primary); font-size: 1.3rem; cursor: pointer;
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
export class PostEditorComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('quillEditorElement') quillEditorElement!: ElementRef;

  private postService = inject(PostService);
  private categoryService = inject(CategoryService);
  private uploadService = inject(UploadService);
  private seoService = inject(SeoService);
  private toastService = inject(ToastService);
  private confirmService = inject(ConfirmService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  private autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private suppressAutoSave = false;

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
    publishedAt: null,
    metaTitle: '',
    metaDescription: '',
    categoryId: 1,
    tags: []
  };

  tagsString = '';
  scheduledAtInput = '';
  changeNote = '';
  slugPreview = '';
  categories: Category[] = [];
  activeTab: 'edit' | 'preview' | 'html' = 'edit';
  saving = false;
  uploadingCover = false;
  errorMessage = '';

  pendingDraft: LocalDraftSnapshot | null = null;
  lastAutoSavedAt: Date | null = null;

  revisions: PostRevision[] = [];
  loadingRevisions = false;
  restoringRevisionId: number | null = null;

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
        this.loadRevisions(this.postId);
      } else {
        this.isEditMode = false;
        this.postId = null;
        this.checkPendingDraft();
      }
    });
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      void this.initQuill();
    }
  }

  ngOnDestroy(): void {
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  mediaUrl(path: string): string {
    return this.seoService.resolveMediaUrl(path);
  }

  private get draftStorageKey(): string {
    return this.postId ? `draft:post:${this.postId}` : 'draft:new';
  }

  private async initQuill(): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || !this.quillEditorElement) return;

    const { default: Quill } = await import('quill');
    if (!this.quillEditorElement?.nativeElement) return;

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
      this.setQuillContentSilently(this.post.content);
    }

    this.quillInstance.on('text-change', () => {
      if (this.suppressAutoSave) return;
      this.post.content = this.quillInstance.root.innerHTML;
      this.scheduleAutoSave();
    });
  }

  private setQuillContentSilently(html: string): void {
    if (!this.quillInstance) return;
    this.suppressAutoSave = true;
    this.quillInstance.root.innerHTML = html || '';
    this.suppressAutoSave = false;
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
        this.scheduleAutoSave();
        this.toastService.success('Cover image uploaded.');
      },
      error: (err) => {
        this.uploadingCover = false;
        this.toastService.error(err.error?.message || 'Cover image upload failed.');
      }
    });
  }

  scheduleAutoSave(): void {
    if (!isPlatformBrowser(this.platformId) || this.suppressAutoSave) return;
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
    }
    this.autoSaveTimer = setTimeout(() => this.persistLocalDraft(), 1500);
  }

  private persistLocalDraft(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const hasContent =
      this.post.title.trim().length > 0 ||
      this.post.summary.trim().length > 0 ||
      this.stripText(this.post.content).length > 0;
    if (!hasContent) return;

    const snapshot: LocalDraftSnapshot = {
      savedAt: new Date().toISOString(),
      post: { ...this.post },
      tagsString: this.tagsString,
      scheduledAtInput: this.scheduledAtInput,
      changeNote: this.changeNote
    };

    try {
      localStorage.setItem(this.draftStorageKey, JSON.stringify(snapshot));
      this.lastAutoSavedAt = new Date(snapshot.savedAt);
    } catch {
      // Ignore storage quota errors
    }
  }

  private checkPendingDraft(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const raw = localStorage.getItem(this.draftStorageKey);
    if (!raw) return;

    try {
      const snapshot: LocalDraftSnapshot = JSON.parse(raw);
      if (!snapshot?.post) return;
      if (this.isEditMode) {
        const differs =
          snapshot.post.title !== this.post.title ||
          snapshot.post.summary !== this.post.summary ||
          snapshot.post.content !== this.post.content ||
          snapshot.tagsString !== this.tagsString;
        if (!differs) return;
      }
      this.pendingDraft = snapshot;
    } catch {
      localStorage.removeItem(this.draftStorageKey);
    }
  }

  restorePendingDraft(): void {
    if (!this.pendingDraft) return;
    this.suppressAutoSave = true;
    this.post = { ...this.pendingDraft.post };
    this.tagsString = this.pendingDraft.tagsString || '';
    this.scheduledAtInput = this.pendingDraft.scheduledAtInput || '';
    this.changeNote = this.pendingDraft.changeNote || '';
    this.onTitleChange();
    this.setQuillContentSilently(this.post.content);
    this.pendingDraft = null;
    this.suppressAutoSave = false;
    this.toastService.success('Local draft restored.');
  }

  discardPendingDraft(): void {
    this.clearLocalDraft();
    this.pendingDraft = null;
  }

  private clearLocalDraft(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    localStorage.removeItem(this.draftStorageKey);
    this.lastAutoSavedAt = null;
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

  clearSchedule(): void {
    this.scheduledAtInput = '';
    this.post.publishedAt = null;
    this.scheduleAutoSave();
  }

  isFutureSchedule(): boolean {
    if (!this.scheduledAtInput) return false;
    const dt = new Date(this.scheduledAtInput);
    return !Number.isNaN(dt.getTime()) && dt.getTime() > Date.now();
  }

  getCategoryName(id: number): string {
    return this.categories.find(c => c.id === id)?.name || 'Category';
  }

  getTagsList(): string[] {
    return this.tagsString.split(',').map(t => t.trim()).filter(t => t.length > 0);
  }

  calculateReadingTime(): number {
    const plain = this.stripText(this.post.content);
    if (!plain) return 1;
    return Math.max(1, Math.ceil(plain.split(/\s+/).length / 200));
  }

  private stripText(html: string): string {
    return (html || '').replace(/<[^>]*>/g, ' ').trim();
  }

  setTab(tab: 'edit' | 'preview' | 'html'): void {
    this.activeTab = tab;
    if (tab === 'edit') {
      this.setQuillContentSilently(this.post.content);
    }
  }

  updateQuillFromHtml(): void {
    this.setQuillContentSilently(this.post.content);
  }

  private toDateTimeLocal(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  loadPostData(id: number): void {
    this.postService.getPostById(id).subscribe({
      next: data => {
        this.suppressAutoSave = true;
        this.post = {
          title: data.title,
          summary: data.summary,
          content: data.content,
          coverImage: data.coverImage,
          isPublished: data.isPublished,
          isFeatured: data.isFeatured,
          publishedAt: data.publishedAt || null,
          metaTitle: data.metaTitle || '',
          metaDescription: data.metaDescription || '',
          categoryId: data.categoryId,
          tags: data.tags
        };
        this.tagsString = data.tags.join(', ');
        this.scheduledAtInput = data.isScheduled ? this.toDateTimeLocal(data.publishedAt) : '';
        this.onTitleChange();
        this.setQuillContentSilently(data.content);
        this.suppressAutoSave = false;
        this.checkPendingDraft();
      },
      error: (err) => {
        if (err.status === 403) {
          this.toastService.error('You do not have permission to edit this article.');
        } else {
          this.toastService.error('Could not load article for editing.');
        }
        this.router.navigate(['/admin/posts']);
      }
    });
  }

  loadRevisions(postId: number): void {
    this.loadingRevisions = true;
    this.postService.getRevisions(postId).subscribe({
      next: revs => {
        this.revisions = revs;
        this.loadingRevisions = false;
      },
      error: () => {
        this.loadingRevisions = false;
      }
    });
  }

  async restoreRevision(rev: PostRevision): Promise<void> {
    if (!this.postId) return;
    const confirmed = await this.confirmService.confirm({
      title: 'Restore Revision',
      message: `Restore "${rev.title}" saved by ${rev.editedByName}? Your current version will be saved as a new snapshot first.`,
      confirmText: 'Restore'
    });
    if (!confirmed) return;

    this.restoringRevisionId = rev.id;
    this.postService.restoreRevision(this.postId, rev.id).subscribe({
      next: restored => {
        this.restoringRevisionId = null;
        this.suppressAutoSave = true;
        this.post.title = restored.title;
        this.post.summary = restored.summary;
        this.post.content = restored.content;
        this.post.coverImage = restored.coverImage;
        this.onTitleChange();
        this.setQuillContentSilently(restored.content);
        this.suppressAutoSave = false;
        this.clearLocalDraft();
        this.loadRevisions(this.postId!);
        this.toastService.success('Revision restored.');
      },
      error: (err) => {
        this.restoringRevisionId = null;
        this.toastService.error(err.error?.message || 'Could not restore revision.');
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

    let publishedAtIso: string | null = null;
    if (this.scheduledAtInput) {
      const parsed = new Date(this.scheduledAtInput);
      if (Number.isNaN(parsed.getTime())) {
        this.errorMessage = 'Please enter a valid scheduled date and time.';
        return;
      }
      publishedAtIso = parsed.toISOString();
    }

    const scheduledInFuture = publish && publishedAtIso !== null && new Date(publishedAtIso).getTime() > Date.now();
    this.saving = true;
    this.post.isPublished = publish;
    this.post.publishedAt = publishedAtIso;
    this.post.tags = this.getTagsList();

    if (this.isEditMode && this.postId) {
      const updateReq: UpdatePostRequest = {
        ...this.post,
        id: this.postId,
        changeNote: this.changeNote.trim() || undefined
      };
      this.postService.updatePost(this.postId, updateReq).subscribe({
        next: () => {
          this.saving = false;
          this.showPreviewModal = false;
          this.clearLocalDraft();
          this.toastService.success(scheduledInFuture ? 'Article scheduled for publication!' : 'Article updated successfully!');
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
          this.clearLocalDraft();
          this.toastService.success(scheduledInFuture ? 'Article scheduled for publication!' : (publish ? 'Article published!' : 'Draft saved!'));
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
