import api from '@/lib/api';
import type { PaginatedResponse, PaginationParams } from './types';

export interface Deal {
  id: string;
  dealCode: string;
  title: string;
  description: string | null;
  value: number;
  probability: number;
  expectedCloseDate: string | null;
  status: 'OPEN' | 'WON' | 'LOST';
  pipelineId: string;
  stageId: string;
  ownerId: string | null;
  customerId: string | null;
  leadId: string | null;
  wonAt: string | null;
  lostAt: string | null;
  lostReason: string | null;
  customer: { id: string; companyName: string; customerCode: string } | null;
  contact: { id: string; firstName: string; lastName: string } | null;
  owner: { id: string; firstName: string; lastName: string } | null;
  lead: { id: string; leadCode: string; title: string } | null;
  stage: { id: string; name: string; color: string; order: number } | null;
  pipeline: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface DealQueryParams extends PaginationParams {
  status?: string;
  pipelineId?: string;
  stageId?: string;
  ownerId?: string;
  customerId?: string;
}

export interface CreateDealPayload {
  title: string;
  description?: string;
  customerId?: string;
  contactId?: string;
  leadId?: string;
  value?: number;
  pipelineId?: string;
  stageId?: string;
  ownerId?: string;
  expectedCloseDate?: string;
}

export interface PipelineKanban {
  stages: Array<{
    stage: { id: string; name: string; order: number; color: string; probability: number; isWon: boolean; isLost: boolean };
    deals: Deal[];
    count: number;
    totalValue: number;
  }>;
}

export const dealService = {
  getAll: (params: DealQueryParams) =>
    api.get<PaginatedResponse<Deal>>('/deals', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<{ data: Deal }>(`/deals/${id}`).then((r) => r.data.data),

  getByPipeline: (pipelineId: string) =>
    api.get<{ data: PipelineKanban }>(`/deals/pipeline/${pipelineId}`).then((r) => r.data.data || r.data),

  create: (payload: CreateDealPayload) =>
    api.post<{ data: Deal }>('/deals', payload).then((r) => r.data.data),

  update: (id: string, payload: Partial<CreateDealPayload>) =>
    api.patch<{ data: Deal }>(`/deals/${id}`, payload).then((r) => r.data.data),

  changeStage: (id: string, stageId: string, lostReason?: string) =>
    api.patch(`/deals/${id}/stage`, { stageId, lostReason }).then((r) => r.data),

  delete: (id: string) => api.delete(`/deals/${id}`),
};
