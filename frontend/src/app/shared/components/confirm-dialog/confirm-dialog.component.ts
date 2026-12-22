import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (confirmService.state(); as modal) {
      <div class="confirm-overlay" (click)="confirmService.respond(false)">
        <div class="confirm-card glass-card animate-fade-in" (click)="$event.stopPropagation()">
          <div class="confirm-header">
            <i [class]="modal.danger ? 'ri-alert-line danger-icon' : 'ri-question-line info-icon'"></i>
            <h3>{{ modal.title }}</h3>
          </div>
          <p class="confirm-message">{{ modal.message }}</p>
          <div class="confirm-actions">
            <button (click)="confirmService.respond(false)" type="button" class="btn btn-secondary btn-sm">
              {{ modal.cancelText }}
            </button>
            <button
              (click)="confirmService.respond(true)"
              type="button"
              [class]="modal.danger ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'"
            >
              {{ modal.confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .confirm-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 3500;
      padding: 1rem;
    }
    .confirm-card {
      width: 100%;
      max-width: 420px;
      padding: 1.75rem;
      background: var(--bg-secondary);
    }
    .confirm-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }
    .danger-icon { color: #f87171; font-size: 1.5rem; }
    .info-icon { color: var(--accent-primary); font-size: 1.5rem; }
    .confirm-message {
      color: var(--text-secondary);
      font-size: 0.95rem;
      line-height: 1.55;
      margin-bottom: 1.5rem;
    }
    .confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
    }
    .btn-danger {
      background: #ef4444;
      color: #fff;
    }
    .btn-danger:hover {
      background: #dc2626;
    }
  `]
})
export class ConfirmDialogComponent {
  confirmService = inject(ConfirmService);
}
