import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationStore } from '../../core/notification-store.service';
import { UserService } from '../../core/user.service';
import { BellComponent } from '../bell/bell.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, BellComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  readonly users = inject(UserService);
  private readonly store = inject(NotificationStore);

  readonly connectionState = this.store.connectionState;

  readonly connectionLabels = {
    connected: 'Real-time connected',
    connecting: 'Reconnecting…',
    disconnected: 'Real-time offline',
  } as const;

  onUserChange(event: Event): void {
    this.users.select((event.target as HTMLSelectElement).value);
  }
}
