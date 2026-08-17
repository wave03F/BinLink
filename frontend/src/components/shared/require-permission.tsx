'use client';

import { useAuthStore } from '@/lib/auth-store';

interface RequireRoleProps {
  role: string | string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Conditionally renders children based on user role.
 * If user doesn't have the required role, renders fallback (or nothing).
 */
export function RequireRole({ role, children, fallback = null }: RequireRoleProps) {
  const hasRole = useAuthStore((s) => s.hasRole);

  const roles = Array.isArray(role) ? role : [role];
  const hasAccess = roles.some((r) => hasRole(r));

  if (!hasAccess) return <>{fallback}</>;
  return <>{children}</>;
}

interface RequirePermissionProps {
  permission: string | string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Conditionally renders children based on user permission.
 * If user doesn't have the required permission, renders fallback (or nothing).
 */
export function RequirePermission({ permission, children, fallback = null }: RequirePermissionProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const permissions = Array.isArray(permission) ? permission : [permission];
  const hasAccess = permissions.some((p) => hasPermission(p));

  if (!hasAccess) return <>{fallback}</>;
  return <>{children}</>;
}
