import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CreateOrderRequest,
  NotificationDto,
  NotificationListResponse,
  OrderDto,
  UnreadCountResponse,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  placeOrder(request: CreateOrderRequest): Observable<OrderDto> {
    return this.http.post<OrderDto>(`${this.baseUrl}/api/orders`, request);
  }

  getNotifications(
    userId: string,
    page: number,
    pageSize: number,
    unreadOnly: boolean,
  ): Observable<NotificationListResponse> {
    const params = new HttpParams()
      .set('userId', userId)
      .set('page', page)
      .set('pageSize', pageSize)
      .set('unreadOnly', unreadOnly);
    return this.http.get<NotificationListResponse>(`${this.baseUrl}/api/notifications`, { params });
  }

  getUnreadCount(userId: string): Observable<UnreadCountResponse> {
    const params = new HttpParams().set('userId', userId);
    return this.http.get<UnreadCountResponse>(`${this.baseUrl}/api/notifications/unread-count`, {
      params,
    });
  }

  markRead(notificationId: string): Observable<NotificationDto> {
    return this.http.put<NotificationDto>(
      `${this.baseUrl}/api/notifications/${notificationId}/read`,
      {},
    );
  }

  markAllRead(userId: string): Observable<UnreadCountResponse> {
    const params = new HttpParams().set('userId', userId);
    return this.http.put<UnreadCountResponse>(
      `${this.baseUrl}/api/notifications/mark-all-read`,
      {},
      { params },
    );
  }

  deleteNotification(notificationId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/notifications/${notificationId}`);
  }

  sendTestNotification(userId: string): Observable<NotificationDto> {
    const params = new HttpParams().set('userId', userId);
    return this.http.post<NotificationDto>(`${this.baseUrl}/api/notifications/test`, {}, { params });
  }
}
