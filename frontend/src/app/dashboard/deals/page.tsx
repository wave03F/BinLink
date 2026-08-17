'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Handshake } from 'lucide-react';
import { useDeals } from '@/hooks/use-deals';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader, SearchInput, StatusBadge, DataTable, type Column } from '@/components/shared';
import { formatCurrency } from '@/lib/utils';
import type { Deal } from '@/services/deal.service';

export default function DealsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isError, refetch } = useDeals({
    search: debouncedSearch,
    page,
    limit: 20,
    status: statusFilter || undefined,
  });

  const columns: Column<Deal>[] = [
    {
      key: 'deal',
      header: 'Deal',
      render: (d) => (
        <div>
          <p className="text-sm font-medium text-gray-900">{d.title}</p>
          <p className="text-xs text-gray-500">{d.dealCode}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (d) => <span className="text-sm text-gray-600">{d.customer?.companyName || '—'}</span>,
    },
    {
      key: 'value',
      header: 'Value',
      render: (d) => <span className="text-sm font-medium text-gray-900">{formatCurrency(d.value || 0)}</span>,
    },
    {
      key: 'stage',
      header: 'Stage',
      render: (d) => (
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: d.stage?.color || '#6B7280' }} />
          <span className="text-sm text-gray-600">{d.stage?.name || '—'}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (d) => <span className="text-sm text-gray-600">{d.owner ? `${d.owner.firstName} ${d.owner.lastName}` : '—'}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Deals"
        count={data?.meta?.totalItems}
        action={
          <button onClick={() => router.push('/dashboard/deals/new')} className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 transition-colors">
            <Plus className="h-4 w-4" />
            New Deal
          </button>
        }
      />

      <div className="flex items-center gap-3">
        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Search deals..."
        />
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none"
        >
          <option value="">All Status</option>
          <option value="OPEN">Open</option>
          <option value="WON">Won</option>
          <option value="LOST">Lost</option>
        </select>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
        <DataTable
          columns={columns}
          data={data?.data || []}
          isLoading={isLoading}
          isError={isError}
          errorMessage="Failed to load deals"
          onRetry={() => refetch()}
          onRowClick={(d) => router.push(`/dashboard/deals/${d.id}`)}
          emptyIcon={Handshake}
          emptyTitle="No deals"
          emptyDescription="Start by creating a deal"
          meta={data?.meta}
          onPageChange={setPage}
          keyExtractor={(d) => d.id}
        />
      </div>
    </div>
  );
}
