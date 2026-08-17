'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Plus, Package } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { PageHeader, SearchInput, DataTable, StatusBadge, type Column } from '@/components/shared';
import { useDebounce } from '@/hooks/use-debounce';

interface Product {
  id: string;
  name: string;
  sku: string;
  category?: { name: string };
  price: number;
  status: string;
}

export default function ProductsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['products', { search: debouncedSearch, page }],
    queryFn: async () => {
      const res = await api.get('/products', {
        params: { search: debouncedSearch, page, limit: 20 },
      });
      return res.data;
    },
  });

  const columns: Column<Product>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (p) => (
        <div>
          <p className="text-sm font-medium text-gray-900">{p.name}</p>
          <p className="text-xs text-gray-500 font-mono">{p.sku}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => <span className="text-sm text-gray-600">{p.category?.name || '—'}</span>,
    },
    {
      key: 'price',
      header: 'Price',
      render: (p) => <span className="text-sm font-medium text-gray-900">{formatCurrency(p.price)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <StatusBadge status={p.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        count={data?.meta?.totalItems}
        action={
          <button
            onClick={() => router.push('/dashboard/products/new')}
            className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-gray-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        }
      />

      <SearchInput
        value={search}
        onChange={(v) => { setSearch(v); setPage(1); }}
        placeholder="Search products..."
      />

      <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
        <DataTable
          columns={columns}
          data={data?.data || []}
          isLoading={isLoading}
          isError={isError}
          errorMessage="Failed to load products"
          onRetry={() => refetch()}
          emptyIcon={Package}
          emptyTitle="No products"
          emptyDescription="Add your first product to get started"
          meta={data?.meta}
          onPageChange={setPage}
          keyExtractor={(p) => p.id}
        />
      </div>
    </div>
  );
}
