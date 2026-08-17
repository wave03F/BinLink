import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { quotationService, type QuotationQueryParams } from '@/services/quotation.service';

export function useQuotations(params: QuotationQueryParams) {
  return useQuery({
    queryKey: ['quotations', params],
    queryFn: () => quotationService.getAll(params),
  });
}

export function useQuotation(id: string) {
  return useQuery({
    queryKey: ['quotations', id],
    queryFn: () => quotationService.getById(id),
    enabled: !!id,
  });
}

export function useCreateQuotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => quotationService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    },
  });
}

export function useSendQuotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => quotationService.send(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    },
  });
}
