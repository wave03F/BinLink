import api from '@/lib/api';
import type { PaginatedResponse, PaginationParams } from './types';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
export type TaskRelatedType = 'CUSTOMER' | 'LEAD' | 'DEAL';

export interface Task {
  id: string;
  title: string;
  description: string | null;
  assignedTo: string;
  relatedType: TaskRelatedType | null;
  relatedId: string | null;
  dueDate: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  createdBy: string;
  assignee: { id: string; firstName: string; lastName: string } | null;
  creator: { id: string; firstName: string; lastName: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskQueryParams extends PaginationParams {
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  relatedType?: TaskRelatedType;
  relatedId?: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  assignedTo: string;
  relatedType?: TaskRelatedType;
  relatedId?: string;
  dueDate?: string;
  priority?: TaskPriority;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  assignedTo?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
}

export const taskService = {
  getAll: (params: TaskQueryParams) =>
    api.get<PaginatedResponse<Task>>('/tasks', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<{ data: Task }>(`/tasks/${id}`).then((r) => r.data.data),

  create: (payload: CreateTaskPayload) =>
    api.post<{ data: Task }>('/tasks', payload).then((r) => r.data.data),

  update: (id: string, payload: UpdateTaskPayload) =>
    api.patch<{ data: Task }>(`/tasks/${id}`, payload).then((r) => r.data.data),

  delete: (id: string) => api.delete(`/tasks/${id}`),
};
