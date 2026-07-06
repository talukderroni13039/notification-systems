import { Component, ElementRef, HostListener, computed, effect, inject, signal, untracked } from '@angular/core';
import { NotificationStore } from '../../core/notification-store.service';
import { NotificationDropdownComponent } from '../notification-dropdown/notification-dropdown.component';

@Component({
  selector: 'app-bell',
  standalone: true,
  imports: [NotificationDropdownComponent],
  templateUrl: './bell.component.html',
  styleUrl: './bell.component.scss',
})
export class BellComponent {
  private readonly store = inject(NotificationStore);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly unreadCount = this.store.unreadCount;
  readonly badgeText = computed(() => (this.unreadCount() > 9 ? '9+' : `${this.unreadCount()}`));

  readonly open = signal(false);
  readonly ringing = signal(false);
  readonly badgePulse = signal(false);

  constructor() {
    // Ring the bell whenever a real-time notification lands.
    effect((onCleanup) => {
      if (this.store.bellRing() === 0) {
        return;
      }
      untracked(() => this.ringing.set(true));
      const timer = setTimeout(() => this.ringing.set(false), 900);
      onCleanup(() => clearTimeout(timer));
    });

    // Pulse the badge whenever the unread count changes.
    let previousCount: number | null = null;
    effect((onCleanup) => {
      const count = this.unreadCount();
      const changed = previousCount !== null && count !== previousCount && count > 0;
      previousCount = count;
      if (!changed) {
        return;
      }
      untracked(() => this.badgePulse.set(true));
      const timer = setTimeout(() => this.badgePulse.set(false), 500);
      onCleanup(() => clearTimeout(timer));
    });
  }

  toggle(): void {
    this.open.update((open) => !open);
    if (this.open()) {
      void this.store.ensureAllFilter();
    }
  }

  close(): void {
    this.open.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }
}
