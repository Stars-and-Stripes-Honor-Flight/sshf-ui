'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import Button from '@mui/material/Button';
import { SignOut as SignOutIcon } from '@phosphor-icons/react/dist/ssr/SignOut';

import { requiredPermissionForPath } from '@/lib/auth/permissions';
import { signOutAndRedirect } from '@/lib/auth/sign-out';
import { useMembershipProbeFailed, usePermissions } from '@/hooks/use-permissions';
import { AccessDenied } from '@/components/core/access-denied';
import { ErrorFallbackLayout } from '@/components/core/error-fallback';
import { rosterOutlinedPrimarySx } from '@/components/main/flight/roster-accessible-primary';

function isSettingsPath(pathname) {
  return (
    typeof pathname === 'string' &&
    (pathname === '/settings' || pathname === '/settings/account' || pathname.startsWith('/settings/account/'))
  );
}

export function FullAccessGuard({ children }) {
  const pathname = usePathname();
  const { can, hasAccess } = usePermissions();
  const membershipProbeFailed = useMembershipProbeFailed();
  const permission = requiredPermissionForPath(pathname);
  const handleLogOut = React.useCallback(() => {
    signOutAndRedirect();
  }, []);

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
        actions={
          <Button
            type="button"
            variant="outlined"
            startIcon={<SignOutIcon size={18} aria-hidden />}
            onClick={handleLogOut}
            sx={(theme) => ({
              minHeight: { xs: '44px', md: '40px' },
              minWidth: { xs: '44px', md: '40px' },
              ...rosterOutlinedPrimarySx(theme),
            })}
          >
            Log out
          </Button>
        }
      />
    );
  }

  return <AccessDenied component="div" replaceContent />;
}
