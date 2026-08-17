'use client';

import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLead, useUpdateLead } from '@/hooks/use-leads';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { leadFormSchema, type LeadFormValues } from '@/lib/validations/lead';
import { toast } from '@/components/shared/toast';

export default function EditLeadPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: lead, isLoading, isError, refetch } = useLead(id);
  const updateMutation = useUpdateLead();

  if (isLoading) return <LoadingState className="min-h-[50vh]" />;
  if (isError || !lead) return <ErrorState message="Failed to load lead" onRetry={() => refetch()} />;

  return <LeadEditForm lead={lead} id={id} router={router} updateMutation={updateMutation} />;
}

function LeadEditForm({ lead, id, router, updateMutation }: any) {
  const { register, handleSubmit, formState: { errors } } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      title: lead.title,
      description: lead.description || '',
      status: lead.status,
      estimatedValue: lead.estimatedValue || undefined,
      expectedCloseDate: lead.expectedCloseDate || '',
    },
  });

  const onSubmit = async (values: LeadFormValues) => {
    try {
      await updateMutation.mutateAsync({
        id,
        payload: {
          ...values,
          description: values.description || undefined,
          estimatedValue: values.estimatedValue || undefined,
          expectedCloseDate: values.expectedCloseDate || undefined,
        },
      });
      toast.success('Lead updated successfully');
      router.push(`/dashboard/leads/${id}`);
    } catch {
      toast.error('Failed to update lead');
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Edit Lead</h1>
        <p className="text-sm text-gray-500 mt-0.5">{lead.leadCode} — {lead.title}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input {...register('title')} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900" />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea {...register('description')} rows={3} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none resize-none" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Value</label>
              <input {...register('estimatedValue')} type="number" min="0" step="0.01" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expected Close</label>
              <input {...register('expectedCloseDate')} type="date" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={updateMutation.isPending} className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50 transition-colors">
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
          <button type="button" onClick={() => router.back()} className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
        </div>
      </form>
    </div>
  );
}
