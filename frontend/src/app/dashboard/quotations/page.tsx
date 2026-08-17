'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, FileText } from 'lucide-react';
import { useQuotations } from '@/hooks/use-quotations';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader, SearchInput, StatusBadge, DataTable, type Column } from '@/components/shared';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { Quotation } from '@/services/quotation.service';

export default function QuotationsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isError, refetch } = useQuotations({
    search: debouncedSearch,
    page,
    limit: 20,
  });

  const columns: Column<Quotation>[] = [
    {
      key: 'number',
      header: 'Number',
      render: (q) => (
        <div>
          <p className="text-sm font-medium text-gray-900">{q.quotationNumber}</p>
          <p className="text-xs text-gray-500">{formatDate(q.issueDate)}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (q) => <span className="text-sm text-gray-600">{q.customer?.companyName || '—'}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      render: (q) => <span className="text-sm font-semibold text-gray-900">{formatCurrency(q.total || 0)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (q) => <StatusBadge status={q.status} />,
    },
    {
      key: 'validUntil',
      header: 'Valid Until',
      render: (q) => <span className="text-sm text-gray-500">{q.validUntil ? formatDate(q.validUntil) : '—'}</span>,
    },
    {
      key: 'createdBy',
      header: 'Created By',
      render: (q) => <span className="text-sm text-gray-600">{q.creator ? `${q.creator.firstName} ${q.creator.lastName}` : '—'}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quotations"
        count={data?.meta?.totalItems}
        action={
          <button onClick={() => router.push('/dashboard/quotations/new')} className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 transition-colors">
            <Plus className="h-4 w-4" />
            New Quotation
          </button>
        }
      />

      <SearchInput
        value={search}
        onChange={(v) => { setSearch(v); setPage(1); }}
        placeholder="Search quotations..."
      />

      <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
        <DataTable
          columns={columns}
          data={data?.data || []}
          isLoading={isLoading}
          isError={isError}
          errorMessage="Failed to load quotations"
          onRetry={() => refetch()}
          onRowClick={(q) => router.push(`/dashboard/quotations/${q.id}`)}
          emptyIcon={FileText}
          emptyTitle="No quotations"
          emptyDescription="Create your first quotation"
          meta={data?.meta}
          onPageChange={setPage}
          keyExtractor={(q) => q.id}
        />
      </div>
    </div>
  );
}
