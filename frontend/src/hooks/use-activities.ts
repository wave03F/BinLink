import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  activityService,
  type ActivityQueryParams,
  type CreateActivityPayload,
} from '@/services/activity.service';

export function useActivities(params: ActivityQueryParams) {
  return useQuery({
    queryKey: ['activities', params],
    queryFn: () => activityService.getAll(params),
  });
}

export function useActivity(id: string) {
  return useQuery({
    queryKey: ['activities', id],
    queryFn: () => activityService.getById(id),
    enabled: !!id,
  });
}

export function useCreateActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateActivityPayload) => activityService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });
}

export function useDeleteActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => activityService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });
}
