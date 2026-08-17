'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Building2, User as UserIcon } from 'lucide-react';
import { useCustomers } from '@/hooks/use-customers';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader, SearchInput, StatusBadge, DataTable, type Column } from '@/components/shared';
import { formatDate } from '@/lib/utils';
import type { Customer } from '@/services/customer.service';

export default function CustomersPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isError, refetch } = useCustomers({
    search: debouncedSearch,
    page,
    limit: 20,
  });

  const columns: Column<Customer>[] = [
    {
      key: 'customer',
      header: 'Customer',
      render: (c) => (
        <div>
          <p className="text-sm font-medium text-gray-900">{c.companyName}</p>
          <p className="text-xs text-gray-500">{c.customerCode}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (c) => (
        <div className="flex items-center gap-1.5">
          {c.type === 'COMPANY' ? <Building2 className="h-3.5 w-3.5 text-gray-400" /> : <UserIcon className="h-3.5 w-3.5 text-gray-400" />}
          <span className="text-sm text-gray-600">{c.type}</span>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (c) =>
        c.contacts?.[0] ? (
          <span className="text-sm text-gray-600">{c.contacts[0].firstName} {c.contacts[0].lastName}</span>
        ) : (
          <span className="text-sm text-gray-400">—</span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge status={c.status} />,
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (c) =>
        c.owner ? (
          <span className="text-sm text-gray-600">{c.owner.firstName} {c.owner.lastName}</span>
        ) : (
          <span className="text-sm text-gray-400">Unassigned</span>
        ),
    },
    {
      key: 'created',
      header: 'Created',
      render: (c) => <span className="text-sm text-gray-500">{formatDate(c.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers"
        count={data?.meta?.totalItems}
        action={
          <button
            onClick={() => router.push('/dashboard/customers/new')}
            className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Customer
          </button>
        }
      />

      <SearchInput
        value={search}
        onChange={(v) => { setSearch(v); setPage(1); }}
        placeholder="Search customers..."
      />

      <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
        <DataTable
          columns={columns}
          data={data?.data || []}
          isLoading={isLoading}
          isError={isError}
          errorMessage="Failed to load customers"
          onRetry={() => refetch()}
          onRowClick={(c) => router.push(`/dashboard/customers/${c.id}`)}
          emptyIcon={Building2}
          emptyTitle="No customers found"
          emptyDescription="Get started by adding your first customer"
          meta={data?.meta}
          onPageChange={setPage}
          keyExtractor={(c) => c.id}
        />
      </div>
    </div>
  );
}
