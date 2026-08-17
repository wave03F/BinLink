'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Target, Flame, Snowflake, Thermometer } from 'lucide-react';
import { useLeads } from '@/hooks/use-leads';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader, SearchInput, StatusBadge, DataTable, type Column } from '@/components/shared';
import { formatCurrency } from '@/lib/utils';
import type { Lead } from '@/services/lead.service';

const tempIcon = (temp: string) => {
  switch (temp) {
    case 'HOT': return <Flame className="h-3.5 w-3.5 text-red-500" />;
    case 'WARM': return <Thermometer className="h-3.5 w-3.5 text-amber-500" />;
    default: return <Snowflake className="h-3.5 w-3.5 text-blue-400" />;
  }
};

export default function LeadsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isError, refetch } = useLeads({
    search: debouncedSearch,
    page,
    limit: 20,
    status: statusFilter || undefined,
  });

  const columns: Column<Lead>[] = [
    {
      key: 'lead',
      header: 'Lead',
      render: (l) => (
        <div>
          <p className="text-sm font-medium text-gray-900">{l.title}</p>
          <p className="text-xs text-gray-500">{l.leadCode}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (l) => <span className="text-sm text-gray-600">{l.customer?.companyName || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (l) => <StatusBadge status={l.status} />,
    },
    {
      key: 'temperature',
      header: 'Temperature',
      render: (l) => (
        <div className="flex items-center gap-1.5">
          {tempIcon(l.temperature)}
          <StatusBadge status={l.temperature} />
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Score',
      render: (l) => (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 rounded-full bg-gray-100">
            <div className="h-1.5 rounded-full bg-blue-600 transition-all" style={{ width: `${l.score}%` }} />
          </div>
          <span className="text-xs text-gray-500">{l.score}</span>
        </div>
      ),
    },
    {
      key: 'value',
      header: 'Value',
      render: (l) => <span className="text-sm text-gray-900">{l.estimatedValue ? formatCurrency(l.estimatedValue) : '—'}</span>,
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (l) => <span className="text-sm text-gray-600">{l.owner ? `${l.owner.firstName} ${l.owner.lastName}` : '—'}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads"
        count={data?.meta?.totalItems}
        action={
          <button onClick={() => router.push('/dashboard/leads/new')} className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 transition-colors">
            <Plus className="h-4 w-4" />
            Add Lead
          </button>
        }
      />

      <div className="flex items-center gap-3">
        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Search leads..."
        />
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-gray-300 focus:outline-none"
        >
          <option value="">All Status</option>
          <option value="NEW">New</option>
          <option value="CONTACTED">Contacted</option>
          <option value="QUALIFIED">Qualified</option>
          <option value="CONVERTED">Converted</option>
          <option value="LOST">Lost</option>
        </select>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
        <DataTable
          columns={columns}
          data={data?.data || []}
          isLoading={isLoading}
          isError={isError}
          errorMessage="Failed to load leads"
          onRetry={() => refetch()}
          onRowClick={(l) => router.push(`/dashboard/leads/${l.id}`)}
          emptyIcon={Target}
          emptyTitle="No leads found"
          emptyDescription="Create your first lead to get started"
          meta={data?.meta}
          onPageChange={setPage}
          keyExtractor={(l) => l.id}
        />
      </div>
    </div>
  );
}
