'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import { alpha } from '@mui/material/styles';
import { House as HouseIcon } from '@phosphor-icons/react/dist/ssr/House';
import { SignOut as SignOutIcon } from '@phosphor-icons/react/dist/ssr/SignOut';

import { paths } from '@/paths';
import {
  ACCESS_DENIED_CONTACT,
  ACCESS_DENIED_MESSAGE,
  ACCESS_DENIED_TITLE,
} from '@/lib/auth/permissions';
import { signOutAndRedirect } from '@/lib/auth/sign-out';
import { usePermissions } from '@/hooks/use-permissions';
import { ErrorFallbackLayout } from '@/components/core/error-fallback';
import { ErrorState } from '@/components/core/error-state';
import { RouterButton } from '@/components/core/router-link';
import { ROSTER_DARK_PRIMARY } from '@/components/main/flight/roster-accessible-primary';

const actionButtonSx = {
  minHeight: { xs: '44px', md: '40px' },
  minWidth: { xs: '44px', md: '40px' },
};

const outlinedDarkSx = {
  '.dark &': {
    color: ROSTER_DARK_PRIMARY,
    borderColor: alpha(ROSTER_DARK_PRIMARY, 0.7),
  },
};

function landingHref(hasAccess) {
  return hasAccess ? paths.home : paths.main.settings.account;
}

/**
 * Shared access-denied state. Page-level uses ErrorFallbackLayout; compact
 * inline 403s use ErrorState. Pass `component="div"` or `"section"` when this
 * sits inside the app layout's `<main>`.
 */
export function AccessDenied({ compact = false, component = 'main', replaceContent = compact }) {
  const { hasAccess } = usePermissions();
  const headingRef = React.useRef(null);
  const href = landingHref(hasAccess);

  React.useEffect(() => {
    if (replaceContent && !compact) {
      headingRef.current?.focus();
    }
  }, [compact, replaceContent]);

  const handleLogOut = React.useCallback(() => {
    signOutAndRedirect();
  }, []);

  if (compact) {
    return (
      <ErrorState
        severity="warning"
        title={ACCESS_DENIED_TITLE}
        message={ACCESS_DENIED_MESSAGE}
        helper={ACCESS_DENIED_CONTACT}
        autoFocusTitle={replaceContent}
        titleRef={headingRef}
        actionLabel="Go to a page you can use"
        actionHref={href}
        secondaryActionLabel="Log out"
        onSecondaryAction={handleLogOut}
      />
    );
  }

  return (
    <ErrorFallbackLayout
      component={component}
      title={ACCESS_DENIED_TITLE}
      message={ACCESS_DENIED_MESSAGE}
      helper={ACCESS_DENIED_CONTACT}
      illustration="/assets/error.svg"
      titleRef={replaceContent ? headingRef : undefined}
      titleTabIndex={replaceContent ? -1 : undefined}
      actions={
        <>
          <RouterButton
            href={href}
            variant="contained"
            startIcon={<HouseIcon size={18} aria-hidden />}
            sx={actionButtonSx}
          >
            Go to a page you can use
          </RouterButton>
          <Button
            type="button"
            variant="outlined"
            startIcon={<SignOutIcon size={18} aria-hidden />}
            onClick={handleLogOut}
            sx={{ ...actionButtonSx, ...outlinedDarkSx }}
          >
            Log out
          </Button>
        </>
      }
    />
  );
}
