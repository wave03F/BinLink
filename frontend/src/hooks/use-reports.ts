import { useQuery } from '@tanstack/react-query';
import { reportService, type ReportQueryParams } from '@/services/report.service';

export function useSalesReport(params?: ReportQueryParams) {
  return useQuery({
    queryKey: ['reports', 'sales', params],
    queryFn: () => reportService.sales(params),
  });
}

export function useLeadReport(params?: ReportQueryParams) {
  return useQuery({
    queryKey: ['reports', 'leads', params],
    queryFn: () => reportService.leads(params),
  });
}

export function useConversionReport(params?: ReportQueryParams) {
  return useQuery({
    queryKey: ['reports', 'conversion', params],
    queryFn: () => reportService.conversion(params),
  });
}

export function useRevenueReport(params?: ReportQueryParams) {
  return useQuery({
    queryKey: ['reports', 'revenue', params],
    queryFn: () => reportService.revenue(params),
  });
}

export function usePipelineReport(params?: ReportQueryParams) {
  return useQuery({
    queryKey: ['reports', 'pipeline', params],
    queryFn: () => reportService.pipeline(params),
  });
}

export function useSalespersonReport(params?: ReportQueryParams) {
  return useQuery({
    queryKey: ['reports', 'salesperson', params],
    queryFn: () => reportService.salesperson(params),
  });
}

export function useQuotationReport(params?: ReportQueryParams) {
  return useQuery({
    queryKey: ['reports', 'quotations', params],
    queryFn: () => reportService.quotations(params),
  });
}
