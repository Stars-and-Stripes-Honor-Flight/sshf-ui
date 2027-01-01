'use client';

import * as React from 'react';
import LockOutlined from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { House as HouseIcon } from '@phosphor-icons/react/dist/ssr/House';
import { SignOut as SignOutIcon } from '@phosphor-icons/react/dist/ssr/SignOut';

import { paths } from '@/paths';
import { ACCESS_DENIED_CONTACT, ACCESS_DENIED_MESSAGE, ACCESS_DENIED_TITLE } from '@/lib/auth/permissions';
import { signOutAndRedirect } from '@/lib/auth/sign-out';
import { usePermissions } from '@/hooks/use-permissions';
import { ErrorFallbackLayout } from '@/components/core/error-fallback';
import { ErrorState } from '@/components/core/error-state';
import { RouterButton } from '@/components/core/router-link';
import { rosterOutlinedPrimarySx } from '@/components/main/flight/roster-accessible-primary';

const actionButtonSx = {
  minHeight: { xs: '44px', md: '40px' },
  minWidth: { xs: '44px', md: '40px' },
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
  const href = landingHref(hasAccess);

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
      announce={replaceContent}
      title={ACCESS_DENIED_TITLE}
      message={ACCESS_DENIED_MESSAGE}
      illustration={null}
      icon={
        <Box
          sx={(theme) => ({
            alignItems: 'center',
            bgcolor: alpha(theme.palette.warning.main, 0.12),
            borderRadius: '50%',
            color: 'warning.main',
            display: 'flex',
            height: '88px',
            justifyContent: 'center',
            width: '88px',
          })}
        >
          <LockOutlined aria-hidden data-testid="access-denied-lock" sx={{ fontSize: 40 }} />
        </Box>
      }
      notice={
        <Box
          sx={(theme) => ({
            bgcolor: alpha(theme.palette.info.main, 0.1),
            border: '1px solid',
            borderColor: alpha(theme.palette.info.main, 0.3),
            borderRadius: 1,
            color: 'text.primary',
            maxWidth: '100%',
            px: 2,
            py: 1.5,
          })}
        >
          <Typography variant="body2">{ACCESS_DENIED_CONTACT}</Typography>
        </Box>
      }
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
            sx={(theme) => ({ ...actionButtonSx, ...rosterOutlinedPrimarySx(theme) })}
          >
            Log out
          </Button>
        </>
      }
    />
  );
}
