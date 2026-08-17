import { useAuthStore } from '@/lib/auth-store';

/**
 * Hook for checking user roles and permissions in UI components.
 * Use this to conditionally show/hide buttons and sections based on the current user's access level.
 */
export function usePermissions() {
  const user = useAuthStore((s) => s.user);
  const hasRole = useAuthStore((s) => s.hasRole);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const isAdmin = hasRole('ADMIN') || hasRole('admin');
  const isManager = isAdmin || hasRole('MANAGER') || hasRole('manager');
  const isSales = isManager || hasRole('SALES') || hasRole('sales');

  return {
    user,
    isAdmin,
    isManager,
    isSales,
    hasRole,
    hasPermission,

    // Common permission checks
    canManageUsers: isAdmin,
    canDeleteCustomers: isManager,
    canDeleteDeals: isManager,
    canViewReports: isManager,
    canManagePipeline: isAdmin,
    canManageProducts: isManager,
  };
}
