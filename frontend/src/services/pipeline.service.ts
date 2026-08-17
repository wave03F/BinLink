import api from '@/lib/api';

export interface PipelineStage {
  id: string;
  pipelineId: string;
  name: string;
  order: number;
  probability: number;
  color: string;
  isWon: boolean;
  isLost: boolean;
}

export interface Pipeline {
  id: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
  stages: PipelineStage[];
}

export const pipelineService = {
  getAll: () =>
    api.get<{ data: Pipeline[] }>('/pipelines').then((r) => r.data.data || r.data),

  getDefault: () =>
    api.get<{ data: Pipeline }>('/pipelines/default').then((r) => r.data.data || r.data),

  getById: (id: string) =>
    api.get<{ data: Pipeline }>(`/pipelines/${id}`).then((r) => r.data.data || r.data),
};
