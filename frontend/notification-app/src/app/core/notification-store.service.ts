import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';
import { NotificationDto } from './models';
import { SignalRService } from './signalr.service';
import { ToastService } from './toast.service';

export type NotificationFilter = 'all' | 'unread';

const PAGE_SIZE = 10;

/**
 * Single source of truth for notification state. The bell badge, dropdown,
 * toasts and the full notifications page all read from here; real-time
 * SignalR events and REST responses are merged into the same signals.
 */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
  private readonly api = inject(ApiService);
  private readonly signalR = inject(SignalRService);
  private readonly toasts = inject(ToastService);

  private currentUserId = '';

  private readonly notificationsSignal = signal<NotificationDto[]>([]);
  private readonly unreadCountSignal = signal(0);
  private readonly totalCountSignal = signal(0);
  private readonly loadingSignal = signal(false);
  private readonly loadingMoreSignal = signal(false);
  private readonly pageSignal = signal(1);
  private readonly filterSignal = signal<NotificationFilter>('all');
  private readonly bellRingSignal = signal(0);

  readonly notifications = this.notificationsSignal.asReadonly();
  readonly unreadCount = this.unreadCountSignal.asReadonly();
  readonly totalCount = this.totalCountSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly loadingMore = this.loadingMoreSignal.asReadonly();
  readonly filter = this.filterSignal.asReadonly();
  /** Increments whenever a notification arrives in real time (drives the bell animation). */
  readonly bellRing = this.bellRingSignal.asReadonly();
  readonly connectionState = this.signalR.state;

  readonly hasMore = computed(() => this.notificationsSignal().length < this.totalCountSignal());

  /** Tears down the previous hub connection, reconnects as the new user and reloads state. */
  async switchUser(userId: string): Promise<void> {
    this.currentUserId = userId;
    this.notificationsSignal.set([]);
    this.unreadCountSignal.set(0);
    this.totalCountSignal.set(0);
    this.filterSignal.set('all');
    void this.signalR.connect(userId, {
      onNotification: (n) => this.onRealtimeNotification(n),
      onUnreadCountChanged: (count) => this.unreadCountSignal.set(count),
    });
    await this.reload();
  }

  async setFilter(filter: NotificationFilter): Promise<void> {
    if (this.filterSignal() !== filter) {
      this.filterSignal.set(filter);
      await this.reload();
    }
  }

  /** The dropdown always shows the unfiltered list; restore it if the page changed the filter. */
  async ensureAllFilter(): Promise<void> {
    await this.setFilter('all');
  }

  async reload(): Promise<void> {
    const userId = this.currentUserId;
    if (!userId) {
      return;
    }
    this.loadingSignal.set(true);
    this.pageSignal.set(1);
    try {
      const response = await firstValueFrom(
        this.api.getNotifications(userId, 1, PAGE_SIZE, this.filterSignal() === 'unread'),
      );
      if (userId !== this.currentUserId) {
        return; // user switched while the request was in flight
      }
      this.notificationsSignal.set(response.items);
      this.totalCountSignal.set(response.totalCount);
      this.unreadCountSignal.set(response.unreadCount);
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async loadMore(): Promise<void> {
    const userId = this.currentUserId;
    if (!userId || this.loadingMoreSignal() || !this.hasMore()) {
      return;
    }
    this.loadingMoreSignal.set(true);
    const nextPage = this.pageSignal() + 1;
    try {
      const response = await firstValueFrom(
        this.api.getNotifications(userId, nextPage, PAGE_SIZE, this.filterSignal() === 'unread'),
      );
      if (userId !== this.currentUserId) {
        return;
      }
      this.pageSignal.set(nextPage);
      this.mergeAppend(response.items);
      this.totalCountSignal.set(response.totalCount);
      this.unreadCountSignal.set(response.unreadCount);
    } finally {
      this.loadingMoreSignal.set(false);
    }
  }

  /** Optimistically marks one notification read; rolls back if the API call fails. */
  markRead(notification: NotificationDto): void {
    if (notification.isRead) {
      return;
    }
    const previousUnread = this.unreadCountSignal();
    this.patch(notification.id, { isRead: true, readAt: new Date().toISOString() });
    this.unreadCountSignal.set(Math.max(0, previousUnread - 1));

    this.api.markRead(notification.id).subscribe({
      error: () => {
        this.patch(notification.id, { isRead: false, readAt: null });
        this.unreadCountSignal.set(previousUnread);
      },
    });
  }

  markAllRead(): void {
    const userId = this.currentUserId;
    const previous = this.notificationsSignal();
    const previousUnread = this.unreadCountSignal();
    const readAt = new Date().toISOString();
    this.notificationsSignal.update((items) =>
      items.map((n) => (n.isRead ? n : { ...n, isRead: true, readAt })),
    );
    this.unreadCountSignal.set(0);

    this.api.markAllRead(userId).subscribe({
      error: () => {
        this.notificationsSignal.set(previous);
        this.unreadCountSignal.set(previousUnread);
      },
    });
  }

  /** Optimistically removes a notification; restores the previous state on failure. */
  delete(notification: NotificationDto): void {
    const previous = this.notificationsSignal();
    const previousUnread = this.unreadCountSignal();
    const previousTotal = this.totalCountSignal();
    this.notificationsSignal.update((items) => items.filter((n) => n.id !== notification.id));
    this.totalCountSignal.set(Math.max(0, previousTotal - 1));
    if (!notification.isRead) {
      this.unreadCountSignal.set(Math.max(0, previousUnread - 1));
    }

    this.api.deleteNotification(notification.id).subscribe({
      error: () => {
        this.notificationsSignal.set(previous);
        this.unreadCountSignal.set(previousUnread);
        this.totalCountSignal.set(previousTotal);
      },
    });
  }

  private onRealtimeNotification(notification: NotificationDto): void {
    if (notification.userId !== this.currentUserId) {
      return;
    }
    // Dedupe by id: the sender's own tab may already hold this notification.
    if (!this.notificationsSignal().some((n) => n.id === notification.id)) {
      this.notificationsSignal.update((items) => [notification, ...items]);
      this.totalCountSignal.update((count) => count + 1);
      // The server broadcasts the authoritative UnreadCountChanged right after,
      // but bump locally so the badge never lags behind the list.
      if (!notification.isRead) {
        this.unreadCountSignal.update((count) => count + 1);
      }
    }
    this.bellRingSignal.update((tick) => tick + 1);
    this.toasts.show(notification);
  }

  private mergeAppend(items: NotificationDto[]): void {
    this.notificationsSignal.update((existing) => {
      const known = new Set(existing.map((n) => n.id));
      return [...existing, ...items.filter((n) => !known.has(n.id))];
    });
  }

  private patch(id: string, changes: Partial<NotificationDto>): void {
    this.notificationsSignal.update((items) =>
      items.map((n) => (n.id === id ? { ...n, ...changes } : n)),
    );
  }
}
