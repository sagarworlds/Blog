import { Injectable, signal } from '@angular/core';

export interface ConfirmState {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  danger: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ConfirmService {
  readonly state = signal<ConfirmState | null>(null);
  private resolver: ((value: boolean) => void) | null = null;

  confirm(options: Partial<ConfirmState> & { message: string }): Promise<boolean> {
    if (this.resolver) {
      this.resolver(false);
    }

    this.state.set({
      title: options.title ?? 'Confirm Action',
      message: options.message,
      confirmText: options.confirmText ?? 'Confirm',
      cancelText: options.cancelText ?? 'Cancel',
      danger: options.danger ?? true
    });

    return new Promise<boolean>(resolve => {
      this.resolver = resolve;
    });
  }

  respond(result: boolean): void {
    const resolve = this.resolver;
    this.resolver = null;
    this.state.set(null);
    if (resolve) {
      resolve(result);
    }
  }
}
