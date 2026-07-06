import { Pipe, PipeTransform } from '@angular/core';

/**
 * Renders an ISO timestamp as a relative phrase. Pass the ClockService's
 * `now()` signal value as the second argument so the output live-updates.
 */
@Pipe({ name: 'timeAgo', standalone: true })
export class TimeAgoPipe implements PipeTransform {
  transform(isoDate: string, nowMs: number): string {
    const seconds = Math.max(0, Math.floor((nowMs - new Date(isoDate).getTime()) / 1000));
    if (seconds < 45) {
      return 'just now';
    }
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
      return minutes <= 1 ? 'a minute ago' : `${minutes} minutes ago`;
    }
    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
      return hours === 1 ? 'an hour ago' : `${hours} hours ago`;
    }
    const days = Math.floor(hours / 24);
    if (days < 7) {
      return days === 1 ? 'yesterday' : `${days} days ago`;
    }
    return new Date(isoDate).toLocaleDateString();
  }
}
