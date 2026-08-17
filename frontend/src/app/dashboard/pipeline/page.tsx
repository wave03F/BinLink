'use client';

import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Handshake, Layers } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';

export default function PipelinePage() {
  const { data: pipelineData, isLoading, isError, refetch } = useQuery({
    queryKey: ['pipeline', 'default'],
    queryFn: async () => {
      const res = await api.get('/pipelines/default');
      const pipeline = res.data.data || res.data;
      const dealsRes = await api.get(`/deals/pipeline/${pipeline.id}`);
      return dealsRes.data.data || dealsRes.data;
    },
  });

  const stages = pipelineData?.stages || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Pipeline</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          View deals across pipeline stages
        </p>
      </div>

      {/* Kanban Board */}
      {isLoading ? (
        <LoadingState className="min-h-[40vh]" />
      ) : isError ? (
        <ErrorState message="Failed to load pipeline data" onRetry={() => refetch()} />
      ) : stages.length === 0 ? (
        <EmptyState icon={Layers} title="No pipeline stages" description="Configure pipeline stages in Settings" />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((stageData: any) => (
            <KanbanColumn
              key={stageData.stage.id}
              stage={stageData.stage}
              deals={stageData.deals || []}
              count={stageData.count}
              totalValue={stageData.totalValue}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function KanbanColumn({ stage, deals, count, totalValue }: any) {
  return (
    <div className="flex-shrink-0 w-72">
      {/* Column header */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: stage.color }}
          />
          <span className="text-[13px] font-semibold text-gray-900">
            {stage.name}
          </span>
          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gray-100 px-1.5 text-[11px] font-medium text-gray-600">
            {count}
          </span>
        </div>
        <span className="text-[11px] font-medium text-gray-400">
          {formatCurrency(totalValue)}
        </span>
      </div>

      {/* Cards */}
      <div className="space-y-2">
        {deals.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-400">No deals</p>
          </div>
        ) : (
          deals.map((deal: any) => (
            <DealCard key={deal.id} deal={deal} />
          ))
        )}
      </div>
    </div>
  );
}

function DealCard({ deal }: { deal: any }) {
  const router = useRouter();

  return (
    <motion.div
      onClick={() => router.push(`/dashboard/deals/${deal.id}`)}
      whileHover={{ y: -3, boxShadow: '0 8px 25px -5px rgba(0,0,0,0.1)' }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.2 }}
      className="group cursor-pointer rounded-lg border border-gray-100 bg-white p-3.5 shadow-sm hover:border-gray-200 transition-colors"
    >
      <p className="text-[13px] font-medium text-gray-900 leading-snug">
        {deal.title}
      </p>
      <p className="mt-1 text-xs text-gray-500">{deal.dealCode}</p>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-[13px] font-semibold text-gray-900">
          {formatCurrency(deal.value || 0)}
        </span>
        {deal.owner && (
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-[10px] font-medium text-gray-600">
            {deal.owner.firstName?.[0]}{deal.owner.lastName?.[0]}
          </div>
        )}
      </div>

      {deal.customer && (
        <div className="mt-2 flex items-center gap-1.5">
          <Handshake className="h-3 w-3 text-gray-400" />
          <span className="text-[11px] text-gray-500 truncate">
            {deal.customer.companyName}
          </span>
        </div>
      )}
    </motion.div>
  );
}
