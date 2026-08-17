'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useCreateQuotation } from '@/hooks/use-quotations';
import { quotationFormSchema, calculateItemTotals, calculateQuotationTotals, type QuotationFormValues } from '@/lib/validations/quotation';
import { formatCurrency } from '@/lib/utils';
import { toast } from '@/components/shared/toast';
import { EntityPicker } from '@/components/shared/entity-picker';

export default function NewQuotationPage() {
  const router = useRouter();
  const createMutation = useCreateQuotation();
  const [customerId, setCustomerId] = useState('');

  const { register, control, handleSubmit, formState: { errors } } = useForm<QuotationFormValues>({
    resolver: zodResolver(quotationFormSchema),
    defaultValues: {
      issueDate: new Date().toISOString().split('T')[0],
      validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      items: [{ description: '', quantity: 1, unitPrice: 0, discount: 0, taxRate: 7 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchedItems = useWatch({ control, name: 'items' });

  // Live calculation
  const totals = calculateQuotationTotals(
    (watchedItems || []).map((item) => ({
      quantity: Number(item.quantity) || 0,
      unitPrice: Number(item.unitPrice) || 0,
      discount: Number(item.discount) || 0,
      taxRate: Number(item.taxRate) ?? 7,
    })),
  );

  const onSubmit = async (values: QuotationFormValues) => {
    try {
      await createMutation.mutateAsync({
        ...values,
        customerId: customerId || values.customerId,
        contactId: values.contactId || undefined,
        dealId: values.dealId || undefined,
        notes: values.notes || undefined,
        terms: values.terms || undefined,
      });
      toast.success('Quotation created successfully');
      router.push('/dashboard/quotations');
    } catch {
      toast.error('Failed to create quotation');
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">New Quotation</h1>
        <p className="text-sm text-gray-500 mt-0.5">Create a quotation with line items</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Header */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Quotation Details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <EntityPicker
              label="Customer"
              endpoint="/customers"
              value={customerId}
              onChange={(id) => setCustomerId(id)}
              displayField="companyName"
              subField="customerCode"
              placeholder="Search customers..."
              required
              error={!customerId && errors.customerId ? errors.customerId.message : undefined}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deal ID</label>
              <input {...register('dealId')} placeholder="Optional" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issue Date *</label>
              <input {...register('issueDate')} type="date" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />
              {errors.issueDate && <p className="mt-1 text-xs text-red-600">{errors.issueDate.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valid Until *</label>
              <input {...register('validUntil')} type="date" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />
              {errors.validUntil && <p className="mt-1 text-xs text-red-600">{errors.validUntil.message}</p>}
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Line Items</h3>
            <button
              type="button"
              onClick={() => append({ description: '', quantity: 1, unitPrice: 0, discount: 0, taxRate: 7 })}
              className="flex items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Plus className="h-3 w-3" /> Add Item
            </button>
          </div>

          {errors.items?.message && <p className="text-xs text-red-600">{errors.items.message}</p>}

          <div className="space-y-3">
            {fields.map((field, index) => {
              const item = watchedItems?.[index];
              const calc = item ? calculateItemTotals({
                quantity: Number(item.quantity) || 0,
                unitPrice: Number(item.unitPrice) || 0,
                discount: Number(item.discount) || 0,
                taxRate: Number(item.taxRate) ?? 7,
              }) : { subtotal: 0, total: 0 };

              return (
                <div key={field.id} className="rounded-lg border border-gray-100 p-3 space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <input
                        {...register(`items.${index}.description`)}
                        placeholder="Item description"
                        className="w-full rounded-md border border-gray-200 px-2.5 py-1.5 text-sm focus:border-gray-900 focus:outline-none"
                      />
                      {errors.items?.[index]?.description && (
                        <p className="mt-0.5 text-xs text-red-600">{errors.items[index]?.description?.message}</p>
                      )}
                    </div>
                    {fields.length > 1 && (
                      <button type="button" onClick={() => remove(index)} className="rounded p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div>
                      <label className="text-[11px] text-gray-500">Qty</label>
                      <input {...register(`items.${index}.quantity`)} type="number" min="0.01" step="0.01" className="w-full rounded-md border border-gray-200 px-2 py-1 text-sm focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-[11px] text-gray-500">Unit Price</label>
                      <input {...register(`items.${index}.unitPrice`)} type="number" min="0" step="0.01" className="w-full rounded-md border border-gray-200 px-2 py-1 text-sm focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-[11px] text-gray-500">Discount %</label>
                      <input {...register(`items.${index}.discount`)} type="number" min="0" max="100" step="0.01" className="w-full rounded-md border border-gray-200 px-2 py-1 text-sm focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-[11px] text-gray-500">Tax %</label>
                      <input {...register(`items.${index}.taxRate`)} type="number" min="0" max="100" step="0.01" className="w-full rounded-md border border-gray-200 px-2 py-1 text-sm focus:outline-none" />
                    </div>
                    <div className="text-right">
                      <label className="text-[11px] text-gray-500">Total</label>
                      <p className="py-1 text-sm font-medium text-gray-900">{formatCurrency(calc.total)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Totals */}
        <div className="rounded-xl border border-gray-100 bg-white p-5">
          <div className="flex flex-col items-end gap-1.5 text-sm">
            <div className="flex gap-8"><span className="text-gray-500">Subtotal</span><span className="font-medium text-gray-900 w-32 text-right">{formatCurrency(totals.subtotal)}</span></div>
            <div className="flex gap-8"><span className="text-gray-500">Discount</span><span className="font-medium text-red-600 w-32 text-right">-{formatCurrency(totals.discount)}</span></div>
            <div className="flex gap-8"><span className="text-gray-500">Tax (VAT)</span><span className="font-medium text-gray-900 w-32 text-right">{formatCurrency(totals.tax)}</span></div>
            <div className="mt-1 pt-2 border-t border-gray-100 flex gap-8"><span className="font-semibold text-gray-900">Grand Total</span><span className="font-bold text-gray-900 w-32 text-right text-lg">{formatCurrency(totals.total)}</span></div>
          </div>
        </div>

        {/* Notes */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea {...register('notes')} rows={3} placeholder="Thank you for your business" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Terms & Conditions</label>
              <textarea {...register('terms')} rows={3} placeholder="Payment within 30 days" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none resize-none" />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={createMutation.isPending} className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50 transition-colors">
            {createMutation.isPending ? 'Creating...' : 'Create Quotation'}
          </button>
          <button type="button" onClick={() => router.back()} className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
