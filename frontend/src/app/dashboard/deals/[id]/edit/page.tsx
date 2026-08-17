'use client';

import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDeal } from '@/hooks/use-deals';
import { dealService } from '@/services/deal.service';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { dealFormSchema, type DealFormValues } from '@/lib/validations/deal';
import { toast } from '@/components/shared/toast';

export default function EditDealPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: deal, isLoading, isError, refetch } = useDeal(id);

  const updateMutation = useMutation({
    mutationFn: (payload: Partial<DealFormValues>) => dealService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      toast.success('Deal updated');
      router.push(`/dashboard/deals/${id}`);
    },
    onError: () => toast.error('Failed to update deal'),
  });

  if (isLoading) return <LoadingState className="min-h-[50vh]" />;
  if (isError || !deal) return <ErrorState message="Failed to load deal" onRetry={() => refetch()} />;

  return <DealEditForm deal={deal} updateMutation={updateMutation} router={router} />;
}

function DealEditForm({ deal, updateMutation, router }: any) {
  const { register, handleSubmit, formState: { errors } } = useForm<DealFormValues>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: {
      title: deal.title,
      description: deal.description || '',
      value: deal.value || 0,
      expectedCloseDate: deal.expectedCloseDate || '',
    },
  });

  const onSubmit = async (values: DealFormValues) => {
    await updateMutation.mutateAsync({
      ...values,
      description: values.description || undefined,
      expectedCloseDate: values.expectedCloseDate || undefined,
    });
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Edit Deal</h1>
        <p className="text-sm text-gray-500 mt-0.5">{deal.dealCode} — {deal.title}</p>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
              <input {...register('value')} type="number" min="0" step="0.01" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none" />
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
