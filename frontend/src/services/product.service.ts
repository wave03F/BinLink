import api from '@/lib/api';
import type { PaginatedResponse, PaginationParams } from './types';

export interface ProductCategory {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  price: number;
  unit: string | null;
  categoryId: string | null;
  category: ProductCategory | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface ProductQueryParams extends PaginationParams {
  status?: string;
  categoryId?: string;
}

export interface CreateProductPayload {
  name: string;
  sku: string;
  description?: string;
  price: number;
  unit?: string;
  categoryId?: string;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface CreateCategoryPayload {
  name: string;
  description?: string;
  isActive?: boolean;
}

export const productService = {
  getAll: (params: ProductQueryParams) =>
    api.get<PaginatedResponse<Product>>('/products', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<{ data: Product }>(`/products/${id}`).then((r) => r.data.data),

  create: (payload: CreateProductPayload) =>
    api.post<{ data: Product }>('/products', payload).then((r) => r.data.data),

  update: (id: string, payload: Partial<CreateProductPayload>) =>
    api.patch<{ data: Product }>(`/products/${id}`, payload).then((r) => r.data.data),

  delete: (id: string) => api.delete(`/products/${id}`),

  // Categories
  getCategories: () =>
    api.get<{ data: ProductCategory[] }>('/products/categories/all').then((r) => r.data.data),

  getActiveCategories: () =>
    api.get<{ data: ProductCategory[] }>('/products/categories/active').then((r) => r.data.data),

  createCategory: (payload: CreateCategoryPayload) =>
    api.post<{ data: ProductCategory }>('/products/categories', payload).then((r) => r.data.data),

  updateCategory: (id: string, payload: Partial<CreateCategoryPayload>) =>
    api.patch<{ data: ProductCategory }>(`/products/categories/${id}`, payload).then((r) => r.data.data),

  deleteCategory: (id: string) => api.delete(`/products/categories/${id}`),
};
