'use client';

import { useParams, useRouter } from 'next/navigation';
import { Handshake, Pencil, Calendar, DollarSign, User as UserIcon } from 'lucide-react';
import { useDeal } from '@/hooks/use-deals';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { Breadcrumb } from '@/components/shared/breadcrumb';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: deal, isLoading, isError, refetch } = useDeal(id);

  if (isLoading) return <LoadingState className="min-h-[50vh]" />;
  if (isError || !deal) return <ErrorState message="Failed to load deal" onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <Breadcrumb items={[
        { label: 'Deals', href: '/dashboard/deals' },
        { label: deal.title },
      ]} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
            <Handshake className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{deal.title}</h1>
            <p className="text-sm text-gray-500">{deal.dealCode}</p>
          </div>
        </div>
        <button
          onClick={() => router.push(`/dashboard/deals/${id}/edit`)}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={DollarSign}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          label="Deal Value"
          value={formatCurrency(deal.value || 0)}
        />
        <SummaryCard
          icon={Calendar}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          label="Expected Close"
          value={deal.expectedCloseDate ? formatDate(deal.expectedCloseDate) : 'Not set'}
        />
        <SummaryCard
          icon={UserIcon}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
          label="Owner"
          value={deal.owner ? `${deal.owner.firstName} ${deal.owner.lastName}` : 'Unassigned'}
        />
      </div>

      {/* Info Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Deal Information</h3>
          <div className="space-y-3">
            <InfoRow label="Status" value={<StatusBadge status={deal.status} />} />
            <InfoRow label="Stage" value={
              deal.stage ? (
                <div className="flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-full" style={{ backgroundColor: deal.stage.color || '#6B7280' }} />
                  <span className="text-sm">{deal.stage.name}</span>
                </div>
              ) : '—'
            } />
            <InfoRow label="Probability" value={deal.probability != null ? `${deal.probability}%` : '—'} />
            <InfoRow label="Created" value={formatDate(deal.createdAt)} />
            {(deal.wonAt || deal.lostAt) && (
              <InfoRow label="Closed" value={formatDate((deal.wonAt ?? deal.lostAt) as string)} />
            )}
            {deal.lostReason && <InfoRow label="Lost Reason" value={deal.lostReason} />}
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Related</h3>
          <div className="space-y-3">
            <InfoRow label="Customer" value={deal.customer?.companyName} />
            <InfoRow label="Contact" value={deal.contact ? `${deal.contact.firstName} ${deal.contact.lastName}` : undefined} />
            <InfoRow label="Lead" value={deal.lead?.title} />
          </div>
        </div>
      </div>

      {/* Description */}
      {deal.description && (
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">Description</h3>
          <p className="text-sm text-gray-600 whitespace-pre-wrap">{deal.description}</p>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon: Icon, iconBg, iconColor, label, value }: {
  icon: any; iconBg: string; iconColor: string; label: string; value: string;
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5">
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconBg}`}>
          <Icon className={`h-4.5 w-4.5 ${iconColor}`} />
        </div>
        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-sm font-semibold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value || '—'}</span>
    </div>
  );
}
