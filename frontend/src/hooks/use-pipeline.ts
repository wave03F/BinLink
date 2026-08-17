import { useQuery } from '@tanstack/react-query';
import { pipelineService } from '@/services/pipeline.service';

export function usePipelines() {
  return useQuery({
    queryKey: ['pipelines'],
    queryFn: () => pipelineService.getAll(),
  });
}

export function useDefaultPipeline() {
  return useQuery({
    queryKey: ['pipelines', 'default'],
    queryFn: () => pipelineService.getDefault(),
  });
}
