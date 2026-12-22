import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContactService } from '../../core/services/contact.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ContactMessage } from '../../core/models/blog.models';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="messages-page">
      <header class="page-header">
        <div>
          <h1>Reader Inquiries</h1>
          <p>Inbox of contact form messages and article submissions ({{ unreadCount() }} unread).</p>
        </div>
      </header>

      <div class="messages-list">
        @for (m of messages; track m.id) {
          <div class="message-card glass-card" [class.unread]="!m.isRead">
            <div class="message-header">
              <div class="sender-info">
                <h4>{{ m.name }} <span>&lt;{{ m.email }}&gt;</span></h4>
                <span class="message-date">{{ m.createdAt | date:'medium' }}</span>
              </div>
              <div class="msg-actions">
                @if (!m.isRead) {
                  <button (click)="markAsRead(m)" class="btn btn-secondary btn-sm">Mark Read</button>
                } @else {
                  <span class="read-badge"><i class="ri-check-double-line"></i> Read</span>
                }
                <button (click)="deleteMessage(m)" class="btn-action btn-delete" title="Delete Message">
                  <i class="ri-delete-bin-line"></i>
                </button>
              </div>
            </div>

            <h3 class="message-subject">{{ m.subject }}</h3>
            <p class="message-body">{{ m.message }}</p>
          </div>
        } @empty {
          <div class="empty-inbox glass-card">
            <i class="ri-mail-check-line empty-icon"></i>
            <h3>No Messages Received</h3>
            <p>Your inbox is clean!</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom: 2rem; }
    .page-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .page-header p { color: var(--text-secondary); font-size: 0.9rem; }

    .messages-list { display: flex; flex-direction: column; gap: 1.25rem; }
    .message-card { padding: 1.5rem; border-left: 4px solid var(--border-color); }
    .message-card.unread { border-left-color: var(--accent-primary); background: rgba(99, 102, 241, 0.05); }

    .message-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.75rem; }
    .sender-info h4 { font-size: 1rem; }
    .sender-info span { color: var(--text-muted); font-weight: normal; font-size: 0.85rem; }
    .message-date { font-size: 0.8rem; color: var(--text-muted); display: block; margin-top: 0.2rem; }
    .msg-actions { display: flex; align-items: center; gap: 0.75rem; }
    .btn-action { background: none; border: none; font-size: 1.15rem; color: var(--text-secondary); cursor: pointer; padding: 0.3rem; }
    .btn-delete:hover { color: #ef4444; }

    .message-subject { font-size: 1.1rem; margin-bottom: 0.5rem; color: var(--accent-primary); }
    .message-body { font-size: 0.95rem; color: var(--text-secondary); line-height: 1.6; white-space: pre-wrap; }
    .read-badge { color: #34d399; font-size: 0.85rem; font-weight: 600; }

    .empty-inbox { text-align: center; padding: 4rem; }
    .empty-icon { font-size: 3rem; color: var(--text-muted); margin-bottom: 1rem; }
  `]
})
export class MessagesComponent implements OnInit {
  private contactService = inject(ContactService);
  private toastService = inject(ToastService);
  private confirmService = inject(ConfirmService);

  messages: ContactMessage[] = [];

  ngOnInit(): void {
    this.loadMessages();
  }

  unreadCount(): number {
    return this.messages.filter(m => !m.isRead).length;
  }

  loadMessages(): void {
    this.contactService.getMessages().subscribe({
      next: res => this.messages = res,
      error: () => this.toastService.error('Could not load messages.')
    });
  }

  markAsRead(msg: ContactMessage): void {
    this.contactService.markAsRead(msg.id).subscribe({
      next: () => {
        msg.isRead = true;
        this.toastService.success('Marked as read.');
      },
      error: () => this.toastService.error('Could not mark message as read.')
    });
  }

  async deleteMessage(msg: ContactMessage): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Message',
      message: `Delete the message from "${msg.name}"?`,
      confirmText: 'Delete',
      danger: true
    });
    if (!confirmed) return;

    this.contactService.deleteMessage(msg.id).subscribe({
      next: () => {
        this.toastService.success('Message deleted.');
        this.loadMessages();
      },
      error: () => this.toastService.error('Could not delete message.')
    });
  }
}
