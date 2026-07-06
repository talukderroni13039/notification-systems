import { Injectable, signal } from '@angular/core';
import { NotificationDto } from './models';

export interface Toast {
  key: number;
  notification: NotificationDto;
  leaving: boolean;
}

const TOAST_LIFETIME_MS = 5000;
const LEAVE_ANIMATION_MS = 250;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextKey = 1;

  private readonly toastsSignal = signal<Toast[]>([]);
  readonly toasts = this.toastsSignal.asReadonly();

  show(notification: NotificationDto): void {
    const toast: Toast = { key: this.nextKey++, notification, leaving: false };
    this.toastsSignal.update((toasts) => [...toasts, toast]);
    setTimeout(() => this.dismiss(toast.key), TOAST_LIFETIME_MS);
  }

  dismiss(key: number): void {
    const toast = this.toastsSignal().find((t) => t.key === key);
    if (!toast || toast.leaving) {
      return;
    }
    this.toastsSignal.update((toasts) =>
      toasts.map((t) => (t.key === key ? { ...t, leaving: true } : t)),
    );
    setTimeout(() => {
      this.toastsSignal.update((toasts) => toasts.filter((t) => t.key !== key));
    }, LEAVE_ANIMATION_MS);
  }
}
