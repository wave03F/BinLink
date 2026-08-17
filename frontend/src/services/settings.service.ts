import api from '@/lib/api';

export interface ProfileUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}

export interface PipelineStage {
  id: string;
  name: string;
  color: string;
  order: number;
  probability: number;
  isWon: boolean;
  isLost: boolean;
}

export interface Pipeline {
  id: string;
  name: string;
  isDefault: boolean;
  stages: PipelineStage[];
}

export const settingsService = {
  // Profile
  getProfile: () =>
    api.get<{ data: any }>('/auth/profile').then((r) => r.data.data),

  updateProfile: (payload: ProfileUpdate) =>
    api.patch<{ data: any }>('/auth/profile', payload).then((r) => r.data.data),

  // Security
  changePassword: (payload: PasswordChange) =>
    api.post('/auth/change-password', payload).then((r) => r.data),

  // Pipeline settings
  getPipelines: () =>
    api.get<{ data: Pipeline[] }>('/deal-stages/pipelines').then((r) => r.data.data),

  updateStage: (id: string, payload: Partial<PipelineStage>) =>
    api.patch<{ data: PipelineStage }>(`/deal-stages/${id}`, payload).then((r) => r.data.data),
};
