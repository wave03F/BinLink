import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '@/services/dashboard.service';

export function useDashboardOverview() {
  return useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: () => dashboardService.getOverview(),
  });
}

export function usePipelineOverview(pipelineId?: string) {
  return useQuery({
    queryKey: ['dashboard', 'pipeline', pipelineId],
    queryFn: () => dashboardService.getPipelineOverview(pipelineId),
  });
}

export function useSalesPerformance() {
  return useQuery({
    queryKey: ['dashboard', 'sales-performance'],
    queryFn: () => dashboardService.getSalesPerformance(),
  });
}
