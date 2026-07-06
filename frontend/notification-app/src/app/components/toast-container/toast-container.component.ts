import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NOTIFICATION_ICONS } from '../../core/models';
import { Toast, ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.scss',
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly icons = NOTIFICATION_ICONS;

  openNotifications(toast: Toast): void {
    this.toastService.dismiss(toast.key);
    void this.router.navigateByUrl('/notifications');
  }

  dismiss(event: MouseEvent, toast: Toast): void {
    event.stopPropagation();
    this.toastService.dismiss(toast.key);
  }
}
