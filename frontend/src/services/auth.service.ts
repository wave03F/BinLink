import api from '@/lib/api';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    avatar: string | null;
    status: string;
    roles: string[];
    permissions: string[];
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

export interface ProfileResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  permissions: string[];
  lastLoginAt: string;
  createdAt: string;
}

export const authService = {
  login: (payload: LoginPayload) =>
    api.post<{ data: LoginResponse }>('/auth/login', payload).then((r) => r.data.data),

  logout: () => api.post('/auth/logout'),

  refresh: (refreshToken: string) =>
    api.post<{ data: { tokens: { accessToken: string; refreshToken: string } } }>('/auth/refresh', { refreshToken }).then((r) => r.data.data),

  getProfile: () =>
    api.get<{ data: ProfileResponse }>('/auth/profile').then((r) => r.data.data),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),
};
