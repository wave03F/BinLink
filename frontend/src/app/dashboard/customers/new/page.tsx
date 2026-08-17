'use client';

import { useRouter } from 'next/navigation';
import { useCreateCustomer } from '@/hooks/use-customers';
import { CustomerForm } from '../_components/customer-form';
import { toast } from '@/components/shared/toast';
import type { CustomerFormValues } from '@/lib/validations/customer';

export default function NewCustomerPage() {
  const router = useRouter();
  const createMutation = useCreateCustomer();

  const handleSubmit = async (values: CustomerFormValues) => {
    try {
      await createMutation.mutateAsync({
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
      });
      toast.success('Customer created successfully');
      router.push('/dashboard/customers');
    } catch {
      toast.error('Failed to create customer');
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">New Customer</h1>
        <p className="text-sm text-gray-500 mt-0.5">Add a new customer to your CRM</p>
      </div>

      <CustomerForm
        onSubmit={handleSubmit}
        isLoading={createMutation.isPending}
        onCancel={() => router.back()}
      />
    </div>
  );
}
