'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Target, Pencil, Flame, Snowflake, Thermometer, ArrowRightLeft } from 'lucide-react';
import { useLead, useConvertLead } from '@/hooks/use-leads';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Breadcrumb } from '@/components/shared/breadcrumb';
import { toast } from '@/components/shared/toast';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: lead, isLoading, isError, refetch } = useLead(id);
  const convertMutation = useConvertLead();
  const [showConvertConfirm, setShowConvertConfirm] = useState(false);

  if (isLoading) return <LoadingState className="min-h-[50vh]" />;
  if (isError || !lead) return <ErrorState message="Failed to load lead" onRetry={() => refetch()} />;

  const handleConvert = async () => {
    try {
      await convertMutation.mutateAsync({
        id,
        payload: { dealTitle: lead.title, dealValue: lead.estimatedValue ?? undefined },
      });
      toast.success('Lead converted to deal successfully');
      router.push('/dashboard/deals');
    } catch {
      toast.error('Failed to convert lead');
    }
    setShowConvertConfirm(false);
  };

  const tempIcon = (temp: string) => {
    switch (temp) {
      case 'HOT': return <Flame className="h-4 w-4 text-red-500" />;
      case 'WARM': return <Thermometer className="h-4 w-4 text-amber-500" />;
      default: return <Snowflake className="h-4 w-4 text-blue-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumb items={[
        { label: 'Leads', href: '/dashboard/leads' },
        { label: lead.title },
      ]} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50">
            <Target className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{lead.title}</h1>
            <p className="text-sm text-gray-500">{lead.leadCode}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {lead.status !== 'CONVERTED' && lead.status !== 'LOST' && (
            <button
              onClick={() => setShowConvertConfirm(true)}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Convert to Deal
            </button>
          )}
          <button
            onClick={() => router.push(`/dashboard/leads/${id}/edit`)}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Lead Information</h3>
          <div className="space-y-3">
            <InfoRow label="Status" value={<StatusBadge status={lead.status} />} />
            <InfoRow label="Temperature" value={
              <div className="flex items-center gap-1.5">
                {tempIcon(lead.temperature)}
                <StatusBadge status={lead.temperature} />
              </div>
            } />
            <InfoRow label="Score" value={
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-16 rounded-full bg-gray-100">
                  <div className="h-1.5 rounded-full bg-blue-600" style={{ width: `${lead.score}%` }} />
                </div>
                <span className="text-xs text-gray-500">{lead.score}/100</span>
              </div>
            } />
            <InfoRow label="Estimated Value" value={lead.estimatedValue ? formatCurrency(lead.estimatedValue) : '—'} />
            <InfoRow label="Expected Close" value={lead.expectedCloseDate ? formatDate(lead.expectedCloseDate) : '—'} />
            <InfoRow label="Created" value={formatDate(lead.createdAt)} />
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Related</h3>
          <div className="space-y-3">
            <InfoRow label="Customer" value={lead.customer?.companyName} />
            <InfoRow label="Contact" value={lead.contact ? `${lead.contact.firstName} ${lead.contact.lastName}` : undefined} />
            <InfoRow label="Owner" value={lead.owner ? `${lead.owner.firstName} ${lead.owner.lastName}` : 'Unassigned'} />
            <InfoRow label="Source" value={lead.source?.name} />
          </div>
        </div>
      </div>

      {/* Description */}
      {lead.description && (
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">Description</h3>
          <p className="text-sm text-gray-600 whitespace-pre-wrap">{lead.description}</p>
        </div>
      )}

      <ConfirmDialog
        open={showConvertConfirm}
        onClose={() => setShowConvertConfirm(false)}
        onConfirm={handleConvert}
        title="Convert lead to deal"
        description={`This will create a new deal "${lead.title}" from this lead. The lead status will be marked as converted.`}
        confirmLabel="Convert"
        variant="warning"
        isLoading={convertMutation.isPending}
      />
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
