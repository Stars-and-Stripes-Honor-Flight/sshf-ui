import * as React from 'react';

import { hasFullAccess, hasPermission } from '@/lib/auth/permissions';

import { useUser } from './use-user';

const NO_PERMISSIONS = [];
const NO_ROLES = [];

export function usePermissions() {
  const { user } = useUser();
  const permissions = user?.permissions ?? NO_PERMISSIONS;
  const roles = user?.roles ?? NO_ROLES;
  const hasAccess = Boolean(user?.hasAccess) || permissions.length > 0;

  const can = React.useCallback((permission) => hasPermission(permissions, permission), [permissions]);

  return React.useMemo(
    () => ({
      can,
      permissions,
      roles,
      hasAccess,
    }),
    [can, hasAccess, permissions, roles]
  );
}

/** True when the user holds the FULL-only permissions (delete, document admin, flight management). */
export function useHasFullAccess() {
  const { permissions } = usePermissions();
  return hasFullAccess(permissions);
}

export function useMembershipProbeFailed() {
  const { user } = useUser();
  return Boolean(user?.membershipProbeFailed);
}
