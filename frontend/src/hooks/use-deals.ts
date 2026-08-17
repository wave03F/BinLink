import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dealService, type DealQueryParams, type CreateDealPayload } from '@/services/deal.service';

export function useDeals(params: DealQueryParams) {
  return useQuery({
    queryKey: ['deals', params],
    queryFn: () => dealService.getAll(params),
  });
}

export function useDeal(id: string) {
  return useQuery({
    queryKey: ['deals', id],
    queryFn: () => dealService.getById(id),
    enabled: !!id,
  });
}

export function usePipelineDeals(pipelineId: string) {
  return useQuery({
    queryKey: ['deals', 'pipeline', pipelineId],
    queryFn: () => dealService.getByPipeline(pipelineId),
    enabled: !!pipelineId,
  });
}

export function useCreateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDealPayload) => dealService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useChangeStage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stageId, lostReason }: { id: string; stageId: string; lostReason?: string }) =>
      dealService.changeStage(id, stageId, lostReason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
