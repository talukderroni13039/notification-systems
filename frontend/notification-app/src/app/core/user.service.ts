import { Injectable, signal } from '@angular/core';
import { DEMO_USERS, DemoUser } from './models';

const STORAGE_KEY = 'orderhub.selectedUserId';

@Injectable({ providedIn: 'root' })
export class UserService {
  readonly users = DEMO_USERS;

  private readonly selectedUserSignal = signal<DemoUser>(this.restore());
  readonly selectedUser = this.selectedUserSignal.asReadonly();

  select(userId: string): void {
    const user = this.users.find((u) => u.id === userId);
    if (user && user.id !== this.selectedUserSignal().id) {
      localStorage.setItem(STORAGE_KEY, user.id);
      this.selectedUserSignal.set(user);
    }
  }

  private restore(): DemoUser {
    const savedId = localStorage.getItem(STORAGE_KEY);
    return this.users.find((u) => u.id === savedId) ?? this.users[0];
  }
}
