import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PostService } from '../../core/services/post.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { AdminComment } from '../../core/models/blog.models';

@Component({
  selector: 'app-comment-moderation',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="comments-page">
      <header class="page-header">
        <div>
          <h1>Comment Moderation</h1>
          <p>Review, approve, hide, or delete reader comments before they appear publicly.</p>
        </div>
        <div class="filter-pills">
          <button (click)="setStatus('pending')" [class.active]="status === 'pending'" class="btn btn-secondary btn-sm">Pending</button>
          <button (click)="setStatus('approved')" [class.active]="status === 'approved'" class="btn btn-secondary btn-sm">Approved</button>
          <button (click)="setStatus('all')" [class.active]="status === 'all'" class="btn btn-secondary btn-sm">All</button>
        </div>
      </header>

      <div class="comments-list">
        @for (c of comments; track c.id) {
          <div class="comment-card glass-card" [class.pending]="!c.isApproved">
            <div class="comment-header">
              <div>
                <h4>{{ c.authorName }} <span class="email">&lt;{{ c.authorEmail }}&gt;</span></h4>
                <div class="meta">
                  <span>On <a [routerLink]="['/post', c.postSlug]" target="_blank" rel="noopener noreferrer" class="post-link">{{ c.postTitle }}</a></span>
                  <span>&bull;</span>
                  <span>{{ c.createdAt | date:'medium' }}</span>
                </div>
              </div>
              <div class="actions">
                <span [class]="c.isApproved ? 'status-approved' : 'status-pending'">
                  {{ c.isApproved ? 'Approved' : 'Pending' }}
                </span>
                @if (!c.isApproved) {
                  <button (click)="approve(c)" class="btn btn-primary btn-sm">Approve</button>
                } @else {
                  <button (click)="reject(c)" class="btn btn-secondary btn-sm">Unapprove</button>
                }
                <button (click)="remove(c)" class="btn-icon btn-delete" title="Delete Comment">
                  <i class="ri-delete-bin-line"></i>
                </button>
              </div>
            </div>
            <p class="comment-body">{{ c.content }}</p>
          </div>
        } @empty {
          <div class="empty-card glass-card">
            <i class="ri-chat-check-line empty-icon"></i>
            <h3>No {{ status === 'all' ? '' : status }} comments</h3>
            <p>You're all caught up!</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem; }
    .page-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .page-header p { color: var(--text-secondary); font-size: 0.9rem; }
    .filter-pills { display: flex; gap: 0.5rem; }
    .filter-pills button.active { background: var(--accent-primary); color: #fff; border-color: var(--accent-primary); }

    .comments-list { display: flex; flex-direction: column; gap: 1.1rem; }
    .comment-card { padding: 1.5rem; border-left: 4px solid #10b981; }
    .comment-card.pending { border-left-color: #f59e0b; background: rgba(245, 158, 11, 0.04); }
    .comment-header { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 0.85rem; }
    .email { color: var(--text-muted); font-weight: normal; font-size: 0.85rem; }
    .meta { display: flex; flex-wrap: wrap; gap: 0.5rem; font-size: 0.82rem; color: var(--text-muted); margin-top: 0.25rem; }
    .post-link { color: var(--accent-primary); }
    .actions { display: flex; align-items: center; gap: 0.6rem; }
    .status-approved { color: #34d399; background: rgba(16, 185, 129, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .status-pending { color: #fbbf24; background: rgba(245, 158, 11, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .btn-icon { background: none; border: none; font-size: 1.15rem; color: var(--text-secondary); cursor: pointer; padding: 0.3rem; }
    .btn-delete:hover { color: #ef4444; }
    .comment-body { color: var(--text-secondary); font-size: 0.95rem; line-height: 1.6; white-space: pre-wrap; }
    .empty-card { text-align: center; padding: 4rem; }
    .empty-icon { font-size: 3rem; color: var(--text-muted); margin-bottom: 1rem; }
  `]
})
export class CommentModerationComponent implements OnInit {
  private postService = inject(PostService);
  private toastService = inject(ToastService);
  private confirmService = inject(ConfirmService);

  comments: AdminComment[] = [];
  status: 'pending' | 'approved' | 'all' = 'pending';

  ngOnInit(): void {
    this.loadComments();
  }

  setStatus(status: 'pending' | 'approved' | 'all'): void {
    this.status = status;
    this.loadComments();
  }

  loadComments(): void {
    this.postService.getComments(this.status).subscribe({
      next: res => this.comments = res,
      error: () => this.toastService.error('Could not load comments.')
    });
  }

  approve(c: AdminComment): void {
    this.postService.approveComment(c.id).subscribe({
      next: () => {
        this.toastService.success('Comment approved.');
        this.loadComments();
      },
      error: () => this.toastService.error('Failed to approve comment.')
    });
  }

  reject(c: AdminComment): void {
    this.postService.rejectComment(c.id).subscribe({
      next: () => {
        this.toastService.info('Comment moved back to pending.');
        this.loadComments();
      },
      error: () => this.toastService.error('Failed to update comment.')
    });
  }

  async remove(c: AdminComment): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Comment',
      message: `Permanently delete the comment from "${c.authorName}"?`,
      confirmText: 'Delete',
      danger: true
    });
    if (!confirmed) return;

    this.postService.deleteComment(c.id).subscribe({
      next: () => {
        this.toastService.success('Comment deleted.');
        this.loadComments();
      },
      error: () => this.toastService.error('Failed to delete comment.')
    });
  }
}
