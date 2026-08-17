'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Phone, Mail, Calendar, FileText, MessageSquare, Clock, Activity } from 'lucide-react';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import { Pagination } from '@/components/shared/pagination';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';

const typeIcons: Record<string, any> = {
  CALL: Phone,
  EMAIL: Mail,
  MEETING: Calendar,
  TASK: FileText,
  NOTE: MessageSquare,
  FOLLOW_UP: Clock,
};

const typeColors: Record<string, string> = {
  CALL: 'bg-blue-50 text-blue-600',
  EMAIL: 'bg-purple-50 text-purple-600',
  MEETING: 'bg-amber-50 text-amber-600',
  TASK: 'bg-emerald-50 text-emerald-600',
  NOTE: 'bg-gray-100 text-gray-600',
  FOLLOW_UP: 'bg-orange-50 text-orange-600',
};

export default function ActivitiesPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['activities', { page }],
    queryFn: async () => {
      const res = await api.get('/activities', { params: { page, limit: 20 } });
      return res.data;
    },
  });

  const activities = data?.data || [];
  const meta = data?.meta;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Activities</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Recent sales activities{meta?.totalItems ? ` (${meta.totalItems})` : ''}
        </p>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white">
        {isLoading ? (
          <LoadingState />
        ) : isError ? (
          <ErrorState message="Failed to load activities" onRetry={() => refetch()} />
        ) : activities.length === 0 ? (
          <EmptyState icon={Activity} title="No activities yet" description="Activities will appear here as you interact with leads and deals" />
        ) : (
          <>
            <div className="divide-y divide-gray-50">
              {activities.map((activity: any) => {
                const Icon = typeIcons[activity.type] || Activity;
                return (
                  <div key={activity.id} className="flex items-start gap-3 px-5 py-4">
                    <div className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg ${typeColors[activity.type] || 'bg-gray-100 text-gray-600'}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                      {activity.description && (
                        <p className="mt-0.5 text-sm text-gray-500 truncate">{activity.description}</p>
                      )}
                      <div className="mt-1 flex items-center gap-3 text-xs text-gray-400">
                        <span>{activity.relatedType}</span>
                        {activity.creator && <span>{activity.creator.firstName} {activity.creator.lastName}</span>}
                        <span>{formatDateTime(activity.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {meta && <Pagination meta={meta} onPageChange={setPage} />}
          </>
        )}
      </div>
    </div>
  );
}
