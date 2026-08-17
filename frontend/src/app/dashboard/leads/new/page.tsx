'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCreateLead } from '@/hooks/use-leads';
import { leadFormSchema, type LeadFormValues } from '@/lib/validations/lead';
import { toast } from '@/components/shared/toast';
import { EntityPicker } from '@/components/shared/entity-picker';

export default function NewLeadPage() {
  const router = useRouter();
  const createMutation = useCreateLead();
  const [customerId, setCustomerId] = useState('');
  const [ownerId, setOwnerId] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: { status: 'NEW' },
  });

  const onSubmit = async (values: LeadFormValues) => {
    try {
      await createMutation.mutateAsync({
        ...values,
        description: values.description || undefined,
        customerId: customerId || undefined,
        contactId: values.contactId || undefined,
        sourceId: values.sourceId || undefined,
        ownerId: ownerId || undefined,
        expectedCloseDate: values.expectedCloseDate || undefined,
      });
      toast.success('Lead created successfully');
      router.push('/dashboard/leads');
    } catch {
      toast.error('Failed to create lead');
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">New Lead</h1>
        <p className="text-sm text-gray-500 mt-0.5">Create a new sales lead</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Lead Information</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              {...register('title')}
              placeholder="New ERP Project"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              {...register('description')}
              rows={3}
              placeholder="Brief description of the opportunity"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900 resize-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Value</label>
              <input
                {...register('estimatedValue')}
                type="number"
                min="0"
                step="0.01"
                placeholder="500000"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
              />
              {errors.estimatedValue && <p className="mt-1 text-xs text-red-600">{errors.estimatedValue.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expected Close Date</label>
              <input
                {...register('expectedCloseDate')}
                type="date"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Relationships</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <EntityPicker
              label="Customer"
              endpoint="/customers"
              value={customerId}
              onChange={(id) => setCustomerId(id)}
              displayField="companyName"
              subField="customerCode"
              placeholder="Search customers..."
            />
            <EntityPicker
              label="Owner"
              endpoint="/users"
              value={ownerId}
              onChange={(id) => setOwnerId(id)}
              displayField={(u) => `${u.firstName} ${u.lastName}`}
              subField="email"
              placeholder="Search users..."
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {createMutation.isPending ? 'Creating...' : 'Create Lead'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
