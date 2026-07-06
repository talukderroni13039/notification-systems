import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ClockService } from '../../core/clock.service';
import { NOTIFICATION_ICONS, NotificationDto } from '../../core/models';
import { TimeAgoPipe } from '../../core/time-ago.pipe';

@Component({
  selector: 'app-notification-item',
  standalone: true,
  imports: [TimeAgoPipe],
  templateUrl: './notification-item.component.html',
  styleUrl: './notification-item.component.scss',
})
export class NotificationItemComponent {
  @Input({ required: true }) notification!: NotificationDto;
  @Output() picked = new EventEmitter<NotificationDto>();
  @Output() removed = new EventEmitter<NotificationDto>();

  readonly clock = inject(ClockService);
  readonly icons = NOTIFICATION_ICONS;

  onDelete(event: MouseEvent): void {
    event.stopPropagation();
    this.removed.emit(this.notification);
  }
}
