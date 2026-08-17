import api from '@/lib/api';

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  department: string | null;
  isPrimary: boolean;
  customerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateContactPayload {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  position?: string;
  department?: string;
  isPrimary?: boolean;
  customerId: string;
}

export const contactService = {
  getByCustomer: (customerId: string) =>
    api.get<{ data: Contact[] }>(`/contacts/customer/${customerId}`).then((r) => r.data.data),

  getById: (id: string) =>
    api.get<{ data: Contact }>(`/contacts/${id}`).then((r) => r.data.data),

  create: (payload: CreateContactPayload) =>
    api.post<{ data: Contact }>('/contacts', payload).then((r) => r.data.data),

  update: (id: string, payload: Partial<CreateContactPayload>) =>
    api.patch<{ data: Contact }>(`/contacts/${id}`, payload).then((r) => r.data.data),

  delete: (id: string) => api.delete(`/contacts/${id}`),
};
