import api from '@/lib/api';
import type { PaginatedResponse, PaginationParams } from './types';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatar: string | null;
  isActive: boolean;
  role: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  roleId?: string;
}

export interface UpdateUserPayload {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  roleId?: string;
  isActive?: boolean;
}

export const userService = {
  getAll: (params: PaginationParams) =>
    api.get<PaginatedResponse<User>>('/users', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<{ data: User }>(`/users/${id}`).then((r) => r.data.data),

  create: (payload: CreateUserPayload) =>
    api.post<{ data: User }>('/users', payload).then((r) => r.data.data),

  update: (id: string, payload: UpdateUserPayload) =>
    api.patch<{ data: User }>(`/users/${id}`, payload).then((r) => r.data.data),

  delete: (id: string) => api.delete(`/users/${id}`),
};
