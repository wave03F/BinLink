'use client';

import { useParams, useRouter } from 'next/navigation';
import { useCustomer, useUpdateCustomer } from '@/hooks/use-customers';
import { CustomerForm } from '../../_components/customer-form';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { toast } from '@/components/shared/toast';
import type { CustomerFormValues } from '@/lib/validations/customer';

export default function EditCustomerPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: customer, isLoading, isError, refetch } = useCustomer(id);
  const updateMutation = useUpdateCustomer();

  if (isLoading) return <LoadingState className="min-h-[50vh]" />;
  if (isError || !customer) return <ErrorState message="Failed to load customer" onRetry={() => refetch()} />;

  const handleSubmit = async (values: CustomerFormValues) => {
    try {
      await updateMutation.mutateAsync({
        id,
        payload: {
          ...values,
          taxId: values.taxId || undefined,
          phone: values.phone || undefined,
          email: values.email || undefined,
          website: values.website || undefined,
          address: values.address || undefined,
          province: values.province || undefined,
          district: values.district || undefined,
          subDistrict: values.subDistrict || undefined,
          postalCode: values.postalCode || undefined,
          country: values.country || undefined,
        },
      });
      toast.success('Customer updated successfully');
      router.push(`/dashboard/customers/${id}`);
    } catch {
      toast.error('Failed to update customer');
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Edit Customer</h1>
        <p className="text-sm text-gray-500 mt-0.5">{customer.customerCode} — {customer.companyName}</p>
      </div>

      <CustomerForm
        defaultValues={{
          type: customer.type,
          companyName: customer.companyName,
          taxId: customer.taxId || '',
          phone: customer.phone || '',
          email: customer.email || '',
          website: customer.website || '',
          address: customer.address || '',
          province: customer.province || '',
          district: customer.district || '',
          subDistrict: customer.subDistrict || '',
          postalCode: customer.postalCode || '',
          country: customer.country || '',
          status: customer.status,
        }}
        onSubmit={handleSubmit}
        isLoading={updateMutation.isPending}
        onCancel={() => router.back()}
      />
    </div>
  );
}
