import { Component, effect, inject, untracked } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar/navbar.component';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';
import { NotificationStore } from './core/notification-store.service';
import { UserService } from './core/user.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, ToastContainerComponent],
  template: `
    <app-navbar />
    <main class="page">
      <router-outlet />
    </main>
    <app-toast-container />
  `,
  styles: `
    .page {
      max-width: 72rem;
      margin: 0 auto;
      padding: 2rem 1.25rem 4rem;
    }
  `,
})
export class AppComponent {
  private readonly users = inject(UserService);
  private readonly store = inject(NotificationStore);

  constructor() {
    // Reconnect the hub and reload notifications whenever the demo user changes
    // (also runs once on startup for the initially selected user). switchUser
    // writes store signals, so it must run untracked: effects may not write
    // signals inside their reactive context (NG0600).
    effect(() => {
      const user = this.users.selectedUser();
      untracked(() => void this.store.switchUser(user.id));
    });
  }
}
