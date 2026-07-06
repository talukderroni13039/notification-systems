export type NotificationType = 'OrderPlaced' | 'OrderShipped' | 'System' | 'Promotion';

export interface NotificationDto {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationListResponse {
  items: NotificationDto[];
  totalCount: number;
  unreadCount: number;
  page: number;
  pageSize: number;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface CreateOrderRequest {
  userId: string;
  productName: string;
  quantity: number;
  totalAmount: number;
}

export interface OrderDto {
  id: string;
  userId: string;
  productName: string;
  quantity: number;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface DemoUser {
  id: string;
  name: string;
}

/** The two users created by the backend seeder (fixed, well-known ids). */
export const DEMO_USERS: DemoUser[] = [
  { id: '11111111-1111-1111-1111-111111111111', name: 'Alice Johnson' },
  { id: '22222222-2222-2222-2222-222222222222', name: 'Bob Martinez' },
];

export const NOTIFICATION_ICONS: Record<NotificationType, string> = {
  OrderPlaced: '🛒',
  OrderShipped: '🚚',
  System: '⚙️',
  Promotion: '🎁',
};

export type ConnectionState = 'connected' | 'connecting' | 'disconnected';
