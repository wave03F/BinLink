'use client';

import { useParams, useRouter } from 'next/navigation';
import { FileText, Send, Printer } from 'lucide-react';
import { useQuotation, useSendQuotation } from '@/hooks/use-quotations';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { Breadcrumb } from '@/components/shared/breadcrumb';
import { toast } from '@/components/shared/toast';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: quotation, isLoading, isError, refetch } = useQuotation(id);
  const sendMutation = useSendQuotation();

  if (isLoading) return <LoadingState className="min-h-[50vh]" />;
  if (isError || !quotation) return <ErrorState message="Failed to load quotation" onRetry={() => refetch()} />;

  const handleSend = async () => {
    try {
      await sendMutation.mutateAsync(id);
      toast.success('Quotation sent successfully');
      refetch();
    } catch {
      toast.error('Failed to send quotation');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <Breadcrumb items={[
        { label: 'Quotations', href: '/dashboard/quotations' },
        { label: quotation.quotationNumber },
      ]} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
            <FileText className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{quotation.quotationNumber}</h1>
            <p className="text-sm text-gray-500">
              Issued {formatDate(quotation.issueDate)}
              {quotation.validUntil && ` · Valid until ${formatDate(quotation.validUntil)}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {quotation.status === 'DRAFT' && (
            <button
              onClick={handleSend}
              disabled={sendMutation.isPending}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              {sendMutation.isPending ? 'Sending...' : 'Send'}
            </button>
          )}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Status & Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-100 bg-white p-5">
          <p className="text-xs text-gray-500 mb-1">Status</p>
          <StatusBadge status={quotation.status} />
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-5">
          <p className="text-xs text-gray-500 mb-1">Customer</p>
          <p className="text-sm font-medium text-gray-900">{quotation.customer?.companyName || '—'}</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-5">
          <p className="text-xs text-gray-500 mb-1">Grand Total</p>
          <p className="text-lg font-bold text-gray-900">{formatCurrency(quotation.total || 0)}</p>
        </div>
      </div>

      {/* Line Items */}
      <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900">Line Items</h3>
        </div>
        {quotation.items && quotation.items.length > 0 ? (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Qty</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Discount</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Tax</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {quotation.items.map((item: any, i: number) => (
                <tr key={item.id || i}>
                  <td className="px-5 py-3.5 text-sm text-gray-900">{item.description}</td>
                  <td className="px-5 py-3.5 text-sm text-gray-600 text-right">{item.quantity}</td>
                  <td className="px-5 py-3.5 text-sm text-gray-600 text-right">{formatCurrency(item.unitPrice)}</td>
                  <td className="px-5 py-3.5 text-sm text-gray-600 text-right">{item.discount || 0}%</td>
                  <td className="px-5 py-3.5 text-sm text-gray-600 text-right">{item.taxRate || 0}%</td>
                  <td className="px-5 py-3.5 text-sm font-medium text-gray-900 text-right">{formatCurrency(item.total || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="px-5 py-8 text-center">
            <p className="text-sm text-gray-400">No items</p>
          </div>
        )}

        {/* Totals */}
        <div className="border-t border-gray-100 px-5 py-4">
          <div className="flex flex-col items-end gap-1.5 text-sm">
            <div className="flex gap-8">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium text-gray-900 w-32 text-right">{formatCurrency(quotation.subtotal || 0)}</span>
            </div>
            {(quotation.discountTotal || quotation.discount) && (
              <div className="flex gap-8">
                <span className="text-gray-500">Discount</span>
                <span className="font-medium text-red-600 w-32 text-right">-{formatCurrency(quotation.discountTotal || quotation.discount || 0)}</span>
              </div>
            )}
            <div className="flex gap-8">
              <span className="text-gray-500">Tax (VAT)</span>
              <span className="font-medium text-gray-900 w-32 text-right">{formatCurrency(quotation.taxTotal || quotation.tax || 0)}</span>
            </div>
            <div className="mt-1 pt-2 border-t border-gray-100 flex gap-8">
              <span className="font-semibold text-gray-900">Grand Total</span>
              <span className="font-bold text-gray-900 w-32 text-right text-lg">{formatCurrency(quotation.total || 0)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes & Terms */}
      {(quotation.notes || quotation.terms) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {quotation.notes && (
            <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-2">
              <h3 className="text-sm font-semibold text-gray-900">Notes</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{quotation.notes}</p>
            </div>
          )}
          {quotation.terms && (
            <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-2">
              <h3 className="text-sm font-semibold text-gray-900">Terms & Conditions</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{quotation.terms}</p>
            </div>
          )}
        </div>
      )}

      {/* Meta */}
      <div className="rounded-xl border border-gray-100 bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs text-gray-500">Created By</p>
            <p className="text-sm font-medium text-gray-900 mt-0.5">
              {quotation.creator ? `${quotation.creator.firstName} ${quotation.creator.lastName}` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Deal</p>
            <p className="text-sm font-medium text-gray-900 mt-0.5">{quotation.deal?.title || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Created</p>
            <p className="text-sm font-medium text-gray-900 mt-0.5">{formatDate(quotation.createdAt)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
