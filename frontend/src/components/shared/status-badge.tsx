import { cn } from '@/lib/utils';

type Variant = 'gray' | 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'indigo' | 'orange';

const variantStyles: Record<Variant, string> = {
  gray: 'bg-gray-100 text-gray-700',
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-700',
  purple: 'bg-purple-50 text-purple-700',
  indigo: 'bg-indigo-50 text-indigo-700',
  orange: 'bg-orange-50 text-orange-700',
};

// Map known statuses to variants
const statusVariantMap: Record<string, Variant> = {
  // Customer
  ACTIVE: 'green',
  INACTIVE: 'gray',
  PROSPECT: 'blue',
  CUSTOMER: 'purple',
  // Lead
  NEW: 'gray',
  CONTACTED: 'blue',
  QUALIFIED: 'green',
  UNQUALIFIED: 'orange',
  CONVERTED: 'purple',
  LOST: 'red',
  // Deal
  OPEN: 'blue',
  WON: 'green',
  // Quotation
  DRAFT: 'gray',
  SENT: 'blue',
  VIEWED: 'indigo',
  ACCEPTED: 'green',
  REJECTED: 'red',
  EXPIRED: 'orange',
  CANCELLED: 'gray',
  // Task priority
  LOW: 'gray',
  MEDIUM: 'blue',
  HIGH: 'orange',
  URGENT: 'red',
  // Task status
  TODO: 'gray',
  IN_PROGRESS: 'blue',
  DONE: 'green',
};

interface StatusBadgeProps {
  status: string;
  variant?: Variant;
  className?: string;
}

export function StatusBadge({ status, variant, className }: StatusBadgeProps) {
  const resolvedVariant = variant || statusVariantMap[status] || 'gray';

  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
        variantStyles[resolvedVariant],
        className,
      )}
    >
      {status}
    </span>
  );
}
