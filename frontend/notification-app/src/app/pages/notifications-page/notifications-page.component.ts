import { Component, computed, inject } from '@angular/core';
import { NotificationDto } from '../../core/models';
import { NotificationFilter, NotificationStore } from '../../core/notification-store.service';
import { NotificationItemComponent } from '../../components/notification-item/notification-item.component';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [NotificationItemComponent],
  templateUrl: './notifications-page.component.html',
  styleUrl: './notifications-page.component.scss',
})
export class NotificationsPageComponent {
  readonly store = inject(NotificationStore);

  readonly skeletonRows = [0, 1, 2, 3, 4];
  readonly showSkeletons = computed(
    () => this.store.loading() && this.store.notifications().length === 0,
  );

  setFilter(filter: NotificationFilter): void {
    void this.store.setFilter(filter);
  }

  onPicked(notification: NotificationDto): void {
    this.store.markRead(notification);
  }

  onRemoved(notification: NotificationDto): void {
    this.store.delete(notification);
  }

  loadMore(): void {
    void this.store.loadMore();
  }
}
