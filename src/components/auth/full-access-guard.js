'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

import { requiredPermissionForPath } from '@/lib/auth/permissions';
import { useMembershipProbeFailed, usePermissions } from '@/hooks/use-permissions';
import { AccessDenied } from '@/components/core/access-denied';
import { ErrorFallbackLayout } from '@/components/core/error-fallback';

function isSettingsPath(pathname) {
  return typeof pathname === 'string' && (pathname === '/settings' || pathname.startsWith('/settings/'));
}

export function FullAccessGuard({ children }) {
  const pathname = usePathname();
  const { can, hasAccess } = usePermissions();
  const membershipProbeFailed = useMembershipProbeFailed();
  const permission = requiredPermissionForPath(pathname);

  if (isSettingsPath(pathname)) {
    return <React.Fragment>{children}</React.Fragment>;
  }

  if (!membershipProbeFailed && (permission ? can(permission) : hasAccess)) {
    return <React.Fragment>{children}</React.Fragment>;
  }

  if (membershipProbeFailed) {
    return (
      <ErrorFallbackLayout
        component="div"
        title="Permissions unavailable"
        message="Could not verify your permissions. Sign in again, or contact an SSHF administrator."
        illustration="/assets/error.svg"
      />
    );
  }

  return <AccessDenied component="div" replaceContent />;
}
