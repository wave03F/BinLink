import api from '@/lib/api';
import type { PaginatedResponse, PaginationParams } from './types';

export type ActivityType = 'CALL' | 'EMAIL' | 'MEETING' | 'TASK' | 'NOTE' | 'FOLLOW_UP';
export type RelatedType = 'CUSTOMER' | 'LEAD' | 'DEAL';

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description: string | null;
  relatedType: RelatedType;
  relatedId: string;
  scheduledAt: string | null;
  completedAt: string | null;
  createdBy: string;
  creator: { id: string; firstName: string; lastName: string } | null;
  createdAt: string;
}

export interface ActivityQueryParams extends PaginationParams {
  type?: ActivityType;
  relatedType?: RelatedType;
  relatedId?: string;
}

export interface CreateActivityPayload {
  type: ActivityType;
  title: string;
  description?: string;
  relatedType: RelatedType;
  relatedId: string;
  scheduledAt?: string;
}

export const activityService = {
  getAll: (params: ActivityQueryParams) =>
    api.get<PaginatedResponse<Activity>>('/activities', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<{ data: Activity }>(`/activities/${id}`).then((r) => r.data.data),

  create: (payload: CreateActivityPayload) =>
    api.post<{ data: Activity }>('/activities', payload).then((r) => r.data.data),

  delete: (id: string) => api.delete(`/activities/${id}`),
};
