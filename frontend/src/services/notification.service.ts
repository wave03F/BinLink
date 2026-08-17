import api from '@/lib/api';
import type { PaginatedResponse } from './types';

export type NotificationType =
  | 'LEAD_HOT'
  | 'DEAL_STAGE_CHANGED'
  | 'DEAL_WON'
  | 'QUOTATION_ACCEPTED'
  | 'QUOTATION_SENT'
  | 'GENERAL';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string | null;
  data: Record<string, any> | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export const notificationService = {
  getAll: (page = 1, limit = 20) =>
    api
      .get<PaginatedResponse<Notification>>('/notifications', { params: { page, limit } })
      .then((r) => r.data),

  getUnreadCount: () =>
    api.get<{ data: { unreadCount: number } }>('/notifications/unread-count').then((r) => r.data.data),

  markAsRead: (id: string) =>
    api.patch<{ data: Notification }>(`/notifications/${id}/read`).then((r) => r.data.data),

  markAllAsRead: () =>
    api.patch('/notifications/read-all').then((r) => r.data),
};
