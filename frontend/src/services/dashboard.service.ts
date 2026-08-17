import api from '@/lib/api';

export interface DashboardOverview {
  totalCustomers: number;
  totalLeads: number;
  totalDeals: number;
  openDeals: number;
  wonDeals: number;
  lostDeals: number;
  pipelineValue: number;
  wonRevenue: number;
  conversionRate: number;
  averageDealSize: number;
}

export interface PipelineOverview {
  stages: Array<{
    id: string;
    name: string;
    order: number;
    color: string;
    probability: number;
    isWon: boolean;
    isLost: boolean;
    dealCount: number;
    totalValue: number;
  }>;
}

export const dashboardService = {
  getOverview: () =>
    api.get<{ data: DashboardOverview }>('/dashboard/overview').then((r) => r.data.data || r.data),

  getPipelineOverview: (pipelineId?: string) =>
    api.get<{ data: PipelineOverview }>('/dashboard/pipeline', { params: { pipelineId } }).then((r) => r.data.data || r.data),

  getSalesPerformance: () =>
    api.get('/dashboard/sales-performance').then((r) => r.data.data || r.data),

  getRecentActivities: (limit = 10) =>
    api.get('/dashboard/recent-activities', { params: { limit } }).then((r) => r.data.data || r.data),
};
