'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';

export default function PipelineSettingsPage() {
  const router = useRouter();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['pipeline-settings'],
    queryFn: async () => {
      const res = await api.get('/pipelines/default');
      return res.data.data || res.data;
    },
  });

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <button
          onClick={() => router.push('/dashboard/settings')}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Settings
        </button>
        <h1 className="text-xl font-semibold text-gray-900">Pipeline Configuration</h1>
        <p className="text-sm text-gray-500 mt-0.5">View and manage your pipeline stages</p>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState message="Failed to load pipeline configuration" onRetry={() => refetch()} />
      ) : (
        <div className="rounded-xl border border-gray-100 bg-white">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900">{data?.name || 'Default Pipeline'}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {data?.stages?.length || 0} stages configured
            </p>
          </div>

          {data?.stages && data.stages.length > 0 ? (
            <div className="divide-y divide-gray-50">
              {data.stages
                .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0))
                .map((stage: any, index: number) => (
                  <div key={stage.id} className="flex items-center gap-3 px-5 py-3.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600">
                      {index + 1}
                    </div>
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: stage.color || '#6B7280' }}
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{stage.name}</p>
                    </div>
                    {stage.probability != null && (
                      <span className="text-xs text-gray-500">{stage.probability}% probability</span>
                    )}
                  </div>
                ))}
            </div>
          ) : (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-gray-400">No stages configured</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
