import { Routes } from '@angular/router';
import { OrderPageComponent } from './pages/order-page/order-page.component';
import { NotificationsPageComponent } from './pages/notifications-page/notifications-page.component';

export const routes: Routes = [
  { path: '', component: OrderPageComponent, title: 'OrderHub — Place Order' },
  { path: 'notifications', component: NotificationsPageComponent, title: 'OrderHub — Notifications' },
  { path: '**', redirectTo: '' },
];
