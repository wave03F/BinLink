import api from '@/lib/api';
import type { PaginatedResponse, PaginationParams } from './types';

export interface Customer {
  id: string;
  customerCode: string;
  type: 'INDIVIDUAL' | 'COMPANY';
  companyName: string;
  taxId: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  province: string | null;
  district: string | null;
  subDistrict: string | null;
  postalCode: string | null;
  country: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PROSPECT' | 'CUSTOMER';
  ownerId: string | null;
  owner: { id: string; firstName: string; lastName: string } | null;
  contacts: Array<{ id: string; firstName: string; lastName: string; email: string | null; phone: string | null }>;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerQueryParams extends PaginationParams {
  type?: string;
  status?: string;
  ownerId?: string;
}

export interface CreateCustomerPayload {
  type: 'INDIVIDUAL' | 'COMPANY';
  companyName: string;
  taxId?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  province?: string;
  district?: string;
  subDistrict?: string;
  postalCode?: string;
  country?: string;
  status?: string;
  ownerId?: string;
}

export const customerService = {
  getAll: (params: CustomerQueryParams) =>
    api.get<PaginatedResponse<Customer>>('/customers', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<{ data: Customer }>(`/customers/${id}`).then((r) => r.data.data),

  create: (payload: CreateCustomerPayload) =>
    api.post<{ data: Customer }>('/customers', payload).then((r) => r.data.data),

  update: (id: string, payload: Partial<CreateCustomerPayload>) =>
    api.patch<{ data: Customer }>(`/customers/${id}`, payload).then((r) => r.data.data),

  delete: (id: string) => api.delete(`/customers/${id}`),
};
