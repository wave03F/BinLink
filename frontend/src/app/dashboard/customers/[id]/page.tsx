'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Building2, User as UserIcon, Pencil, Trash2, Mail, Phone, Globe, MapPin } from 'lucide-react';
import { useCustomer, useDeleteCustomer } from '@/hooks/use-customers';
import { usePermissions } from '@/hooks/use-permissions';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Breadcrumb } from '@/components/shared/breadcrumb';
import { toast } from '@/components/shared/toast';
import { formatDate } from '@/lib/utils';

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: customer, isLoading, isError, refetch } = useCustomer(id);
  const deleteMutation = useDeleteCustomer();
  const { canDeleteCustomers } = usePermissions();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (isLoading) return <LoadingState className="min-h-[50vh]" />;
  if (isError || !customer) return <ErrorState message="Failed to load customer" onRetry={() => refetch()} />;

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success('Customer deleted');
      router.push('/dashboard/customers');
    } catch {
      toast.error('Failed to delete customer');
    }
    setShowDeleteConfirm(false);
  };

  return (
    <div className="space-y-6">
      <Breadcrumb items={[
        { label: 'Customers', href: '/dashboard/customers' },
        { label: customer.companyName },
      ]} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
            {customer.type === 'COMPANY' ? <Building2 className="h-5 w-5 text-gray-600" /> : <UserIcon className="h-5 w-5 text-gray-600" />}
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{customer.companyName}</h1>
            <p className="text-sm text-gray-500">{customer.customerCode}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push(`/dashboard/customers/${id}/edit`)}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          {canDeleteCustomers && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Basic Information</h3>
          <div className="space-y-3">
            <InfoRow label="Type" value={customer.type} />
            <InfoRow label="Status" value={<StatusBadge status={customer.status} />} />
            <InfoRow label="Tax ID" value={customer.taxId} />
            <InfoRow label="Created" value={formatDate(customer.createdAt)} />
            <InfoRow label="Owner" value={customer.owner ? `${customer.owner.firstName} ${customer.owner.lastName}` : 'Unassigned'} />
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Contact Details</h3>
          <div className="space-y-3">
            {customer.email && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Mail className="h-4 w-4 text-gray-400" />
                {customer.email}
              </div>
            )}
            {customer.phone && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Phone className="h-4 w-4 text-gray-400" />
                {customer.phone}
              </div>
            )}
            {customer.website && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Globe className="h-4 w-4 text-gray-400" />
                {customer.website}
              </div>
            )}
            {customer.address && (
              <div className="flex items-start gap-2 text-sm text-gray-600">
                <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                <span>
                  {[customer.address, customer.subDistrict, customer.district, customer.province, customer.postalCode, customer.country]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </div>
            )}
            {!customer.email && !customer.phone && !customer.website && !customer.address && (
              <p className="text-sm text-gray-400">No contact information</p>
            )}
          </div>
        </div>
      </div>

      {/* Contacts */}
      {customer.contacts && customer.contacts.length > 0 && (
        <div className="rounded-xl border border-gray-100 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Contacts ({customer.contacts.length})</h3>
          <div className="divide-y divide-gray-50">
            {customer.contacts.map((contact: any) => (
              <div key={contact.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-700">
                  {contact.firstName?.[0]}{contact.lastName?.[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{contact.firstName} {contact.lastName}</p>
                  <p className="text-xs text-gray-500">{contact.email || contact.phone || contact.position || ''}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete customer"
        description={`Are you sure you want to delete "${customer.companyName}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value || '—'}</span>
    </div>
  );
}
