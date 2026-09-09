import api from '@/lib/api';
import type { PaginatedResponse, PaginationParams } from './types';

export interface QuotationItem {
  id: string;
  productId: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
  subtotal: number;
  total: number;
  sortOrder: number;
  product: { id: string; name: string; sku: string } | null;
}

export interface Quotation {
  id: string;
  quotationNumber: string;
  customerId: string | null;
  contactId: string | null;
  dealId: string | null;
  issueDate: string;
  validUntil: string;
  status: 'DRAFT' | 'SENT' | 'VIEWED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  notes: string | null;
  terms: string | null;
  customer: { id: string; companyName: string; customerCode: string } | null;
  contact: { id: string; firstName: string; lastName: string } | null;
  creator: { id: string; firstName: string; lastName: string } | null;
  deal: { id: string; dealCode: string; title: string } | null;
  items: QuotationItem[];
  createdAt: string;
  updatedAt: string;
}

export interface QuotationQueryParams extends PaginationParams {
  status?: string;
  customerId?: string;
  dealId?: string;
  createdBy?: string;
}

export const quotationService = {
  getAll: (params: QuotationQueryParams) =>
    api.get<PaginatedResponse<Quotation>>('/quotations', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<{ data: Quotation }>(`/quotations/${id}`).then((r) => r.data.data),

  create: (payload: any) =>
    api.post<{ data: Quotation }>('/quotations', payload).then((r) => r.data.data),

  update: (id: string, payload: any) =>
    api.patch<{ data: Quotation }>(`/quotations/${id}`, payload).then((r) => r.data.data),

  send: (id: string) => api.patch(`/quotations/${id}/send`).then((r) => r.data),
  accept: (id: string) => api.patch(`/quotations/${id}/accept`).then((r) => r.data),
  reject: (id: string) => api.patch(`/quotations/${id}/reject`).then((r) => r.data),
  cancel: (id: string) => api.patch(`/quotations/${id}/cancel`).then((r) => r.data),
  delete: (id: string) => api.delete(`/quotations/${id}`),
};
