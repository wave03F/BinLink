import api from '@/lib/api';
import type { PaginatedResponse, PaginationParams } from './types';

export interface Lead {
  id: string;
  leadCode: string;
  title: string;
  description: string | null;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'UNQUALIFIED' | 'CONVERTED' | 'LOST';
  score: number;
  temperature: 'COLD' | 'WARM' | 'HOT';
  estimatedValue: number | null;
  expectedCloseDate: string | null;
  ownerId: string | null;
  customerId: string | null;
  owner: { id: string; firstName: string; lastName: string } | null;
  customer: { id: string; companyName: string; customerCode: string } | null;
  contact: { id: string; firstName: string; lastName: string } | null;
  source: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadQueryParams extends PaginationParams {
  status?: string;
  temperature?: string;
  ownerId?: string;
  sourceId?: string;
  customerId?: string;
}

export interface CreateLeadPayload {
  title: string;
  description?: string;
  customerId?: string;
  contactId?: string;
  sourceId?: string;
  status?: string;
  ownerId?: string;
  estimatedValue?: number;
  expectedCloseDate?: string;
}

export const leadService = {
  getAll: (params: LeadQueryParams) =>
    api.get<PaginatedResponse<Lead>>('/leads', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<{ data: Lead }>(`/leads/${id}`).then((r) => r.data.data),

  create: (payload: CreateLeadPayload) =>
    api.post<{ data: Lead }>('/leads', payload).then((r) => r.data.data),

  update: (id: string, payload: Partial<CreateLeadPayload>) =>
    api.patch<{ data: Lead }>(`/leads/${id}`, payload).then((r) => r.data.data),

  convert: (id: string, payload: { dealTitle: string; dealValue?: number; stageId?: string }) =>
    api.post(`/leads/${id}/convert`, payload).then((r) => r.data),

  delete: (id: string) => api.delete(`/leads/${id}`),
};
