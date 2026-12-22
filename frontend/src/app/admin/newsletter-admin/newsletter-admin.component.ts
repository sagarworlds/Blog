import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { NewsletterService } from '../../core/services/newsletter.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { NewsletterSubscriber } from '../../core/models/blog.models';

@Component({
  selector: 'app-newsletter-admin',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="newsletter-page">
      <header class="page-header">
        <div>
          <h1>Newsletter Subscribers</h1>
          <p>{{ subscribers.length }} total subscriber{{ subscribers.length === 1 ? '' : 's' }} registered for updates.</p>
        </div>
        @if (subscribers.length > 0) {
          <button (click)="exportCsv()" class="btn btn-secondary btn-sm">
            <i class="ri-download-2-line"></i> Export CSV
          </button>
        }
      </header>

      <div class="table-card glass-card">
        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Subscribed</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (s of subscribers; track s.id) {
                <tr>
                  <td class="font-bold">{{ s.email }}</td>
                  <td>{{ s.subscribedAt | date:'medium' }}</td>
                  <td>
                    <span [class]="s.isActive ? 'status-active' : 'status-inactive'">
                      {{ s.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    <button (click)="deleteSubscriber(s)" class="btn-icon btn-delete" title="Remove Subscriber">
                      <i class="ri-delete-bin-line"></i>
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="text-center">No subscribers yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem; }
    .page-header h1 { font-size: 1.8rem; margin-bottom: 0.3rem; }
    .page-header p { color: var(--text-secondary); font-size: 0.9rem; }
    .table-card { padding: 1.5rem; }
    .table-wrap { overflow-x: auto; }
    .admin-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    .admin-table th, .admin-table td { padding: 0.9rem 1rem; text-align: left; border-bottom: 1px solid var(--border-color); }
    .admin-table th { color: var(--text-muted); font-weight: 600; font-size: 0.82rem; text-transform: uppercase; }
    .font-bold { font-weight: 600; }
    .status-active { color: #34d399; background: rgba(16, 185, 129, 0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .status-inactive { color: var(--text-muted); background: var(--bg-input); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.78rem; font-weight: 600; }
    .btn-icon { background: none; border: none; font-size: 1.15rem; color: var(--text-secondary); cursor: pointer; }
    .btn-delete:hover { color: #ef4444; }
    .text-center { text-align: center; color: var(--text-muted); padding: 2rem 0; }
  `]
})
export class NewsletterAdminComponent implements OnInit {
  private newsletterService = inject(NewsletterService);
  private toastService = inject(ToastService);
  private confirmService = inject(ConfirmService);
  private platformId = inject(PLATFORM_ID);

  subscribers: NewsletterSubscriber[] = [];

  ngOnInit(): void {
    this.loadSubscribers();
  }

  loadSubscribers(): void {
    this.newsletterService.getSubscribers().subscribe({
      next: res => this.subscribers = res,
      error: () => this.toastService.error('Could not load subscribers.')
    });
  }

  async deleteSubscriber(sub: NewsletterSubscriber): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Remove Subscriber',
      message: `Remove "${sub.email}" from the newsletter list?`,
      confirmText: 'Remove',
      danger: true
    });
    if (!confirmed) return;

    this.newsletterService.deleteSubscriber(sub.id).subscribe({
      next: () => {
        this.toastService.success('Subscriber removed.');
        this.loadSubscribers();
      },
      error: () => this.toastService.error('Could not remove subscriber.')
    });
  }

  exportCsv(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const rows = [
      'email,subscribedAt,isActive',
      ...this.subscribers.map(s => `"${s.email.replace(/"/g, '""')}","${s.subscribedAt}",${s.isActive}`)
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'newsletter-subscribers.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
}
