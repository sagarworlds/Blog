import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast-item" [class]="'toast-' + toast.type">
          <i [class]="iconFor(toast.type)"></i>
          <span class="toast-msg">{{ toast.message }}</span>
          <button (click)="toastService.dismiss(toast.id)" class="toast-close" aria-label="Dismiss">
            <i class="ri-close-line"></i>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      z-index: 3000;
      max-width: 380px;
      width: calc(100vw - 3rem);
    }
    .toast-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.9rem 1.1rem;
      border-radius: var(--radius-sm);
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      box-shadow: var(--shadow-lg);
      color: var(--text-primary);
      font-size: 0.92rem;
      animation: fadeIn 0.25s ease forwards;
    }
    .toast-success { border-left: 4px solid #10b981; }
    .toast-success > i { color: #34d399; font-size: 1.2rem; }
    .toast-error { border-left: 4px solid #ef4444; }
    .toast-error > i { color: #f87171; font-size: 1.2rem; }
    .toast-info { border-left: 4px solid var(--accent-primary); }
    .toast-info > i { color: var(--accent-primary); font-size: 1.2rem; }
    .toast-msg { flex: 1; line-height: 1.4; }
    .toast-close {
      background: none;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 1.1rem;
      display: inline-flex;
    }
    .toast-close:hover { color: var(--text-primary); }
  `]
})
export class ToastContainerComponent {
  toastService = inject(ToastService);

  iconFor(type: 'success' | 'error' | 'info'): string {
    if (type === 'success') return 'ri-checkbox-circle-fill';
    if (type === 'error') return 'ri-error-warning-fill';
    return 'ri-information-fill';
  }
}
