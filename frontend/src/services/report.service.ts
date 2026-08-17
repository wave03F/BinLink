import api from '@/lib/api';

export interface ReportQueryParams {
  startDate?: string;
  endDate?: string;
  ownerId?: string;
  pipelineId?: string;
}

export interface SalesReportRow {
  period: string;
  totalDeals: number;
  wonDeals: number;
  lostDeals: number;
  openDeals: number;
  wonRevenue: number;
  totalValue: number;
}

export interface LeadReportRow {
  source: string;
  status: string;
  count: number;
}

export interface ConversionReportRow {
  period: string;
  totalLeads: number;
  converted: number;
  qualified: number;
  lost: number;
}

export interface RevenueReportRow {
  period: string;
  revenue: number;
  dealCount: number;
}

export interface PipelineReportRow {
  stageName: string;
  dealCount: number;
  totalValue: number;
  avgValue: number;
}

export interface SalespersonReportRow {
  salesperson: string;
  totalDeals: number;
  wonDeals: number;
  lostDeals: number;
  totalRevenue: number;
  winRate: number;
}

export interface QuotationReportRow {
  status: string;
  count: number;
  totalAmount: number;
}

export interface ReportResponse<T> {
  report: string;
  filters: ReportQueryParams;
  data: T[];
}

export const reportService = {
  sales: (params?: ReportQueryParams) =>
    api.get<{ data: ReportResponse<SalesReportRow> }>('/reports/sales', { params }).then((r) => r.data.data || r.data),

  leads: (params?: ReportQueryParams) =>
    api.get<{ data: ReportResponse<LeadReportRow> }>('/reports/leads', { params }).then((r) => r.data.data || r.data),

  conversion: (params?: ReportQueryParams) =>
    api.get<{ data: ReportResponse<ConversionReportRow> }>('/reports/conversion', { params }).then((r) => r.data.data || r.data),

  revenue: (params?: ReportQueryParams) =>
    api.get<{ data: ReportResponse<RevenueReportRow> }>('/reports/revenue', { params }).then((r) => r.data.data || r.data),

  pipeline: (params?: ReportQueryParams) =>
    api.get<{ data: ReportResponse<PipelineReportRow> }>('/reports/pipeline', { params }).then((r) => r.data.data || r.data),

  salesperson: (params?: ReportQueryParams) =>
    api.get<{ data: ReportResponse<SalespersonReportRow> }>('/reports/salesperson', { params }).then((r) => r.data.data || r.data),

  quotations: (params?: ReportQueryParams) =>
    api.get<{ data: ReportResponse<QuotationReportRow> }>('/reports/quotations', { params }).then((r) => r.data.data || r.data),
};
