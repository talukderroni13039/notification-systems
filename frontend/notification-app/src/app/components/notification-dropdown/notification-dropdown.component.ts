import { Component, EventEmitter, Output, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationDto } from '../../core/models';
import { NotificationStore } from '../../core/notification-store.service';
import { NotificationItemComponent } from '../notification-item/notification-item.component';

@Component({
  selector: 'app-notification-dropdown',
  standalone: true,
  imports: [NotificationItemComponent],
  templateUrl: './notification-dropdown.component.html',
  styleUrl: './notification-dropdown.component.scss',
})
export class NotificationDropdownComponent {
  @Output() closed = new EventEmitter<void>();

  readonly store = inject(NotificationStore);
  private readonly router = inject(Router);

  readonly skeletonRows = [0, 1, 2];
  readonly showSkeletons = computed(
    () => this.store.loading() && this.store.notifications().length === 0,
  );

  onPicked(notification: NotificationDto): void {
    this.store.markRead(notification);
  }

  onRemoved(notification: NotificationDto): void {
    this.store.delete(notification);
  }

  markAllRead(): void {
    this.store.markAllRead();
  }

  viewAll(event: Event): void {
    event.preventDefault();
    this.closed.emit();
    void this.router.navigateByUrl('/notifications');
  }
}
