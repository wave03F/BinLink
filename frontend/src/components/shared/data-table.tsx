'use client';

import type { PaginationMeta } from '@/services/types';
import { Pagination } from './pagination';
import { LoadingState } from './loading-state';
import { ErrorState } from './error-state';
import { EmptyState } from './empty-state';
import type { LucideIcon } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onRowClick?: (item: T) => void;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyDescription?: string;
  meta?: PaginationMeta;
  onPageChange?: (page: number) => void;
  keyExtractor: (item: T) => string;
}

export function DataTable<T>({
  columns,
  data,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onRowClick,
  emptyIcon,
  emptyTitle = 'No data found',
  emptyDescription,
  meta,
  onPageChange,
  keyExtractor,
}: DataTableProps<T>) {
  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message={errorMessage} onRetry={onRetry} />;

  if (!data || data.length === 0) {
    if (emptyIcon) {
      return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />;
    }
    return (
      <div className="py-12 text-center">
        <p className="text-sm font-medium text-gray-900">{emptyTitle}</p>
        {emptyDescription && <p className="mt-1 text-sm text-gray-500">{emptyDescription}</p>}
      </div>
    );
  }

  return (
    <>
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50/50">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${col.className || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {data.map((item) => (
            <tr
              key={keyExtractor(item)}
              onClick={() => onRowClick?.(item)}
              onKeyDown={(e) => {
                if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onRowClick(item);
                }
              }}
              tabIndex={onRowClick ? 0 : undefined}
              role={onRowClick ? 'button' : undefined}
              className={onRowClick ? 'hover:bg-gray-50/50 cursor-pointer transition-colors focus:outline-none focus:bg-blue-50/50 focus:ring-1 focus:ring-inset focus:ring-blue-200' : ''}
            >
              {columns.map((col) => (
                <td key={col.key} className={`px-5 py-3.5 ${col.className || ''}`}>
                  {col.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {meta && onPageChange && <Pagination meta={meta} onPageChange={onPageChange} />}
    </>
  );
}
