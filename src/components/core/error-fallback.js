'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { ArrowClockwise as ArrowClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowClockwise';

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

function FallbackAction({ action, variant }) {
  if (!action?.label) {
    return null;
  }

  const outlinedSx = variant === 'outlined' ? outlinedDarkSx : undefined;
  const startIcon = action.label === 'Try again' ? <ArrowClockwiseIcon size={18} aria-hidden /> : undefined;
  const sx = { ...actionButtonSx, ...outlinedSx };

  if (action.href) {
    return (
      <RouterButton href={action.href} variant={variant} startIcon={startIcon} sx={sx}>
        {action.label}
      </RouterButton>
    );
  }

  return (
    <Button type="button" variant={variant} startIcon={startIcon} onClick={action.onClick} sx={sx}>
      {action.label}
    </Button>
  );
}

/**
 * Shared full-page (or in-section) status layout. AccessDenied (#32) can reuse
 * this shell with its own title, illustration, and actions.
 */
export function ErrorFallbackLayout({
  title,
  message,
  illustration = '/assets/error.svg',
  illustrationAlt = '',
  actions,
  helper,
  children,
  component = 'main',
  titleRef,
  titleTabIndex,
}) {
  return (
    <Box
      component={component}
      sx={{
        alignItems: 'center',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        minHeight: '100%',
        py: '64px',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={6}>
          {illustration ? (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Box
                alt={illustrationAlt}
                component="img"
                src={illustration}
                sx={{ height: 'auto', maxWidth: '100%', width: '200px' }}
              />
            </Box>
          ) : null}
          <Stack spacing={1} sx={{ textAlign: 'center' }}>
            {title ? (
              <Typography variant="h4" ref={titleRef} tabIndex={titleTabIndex}>
                {title}
              </Typography>
            ) : null}
            {message ? <Typography color="text.secondary">{message}</Typography> : null}
          </Stack>
          {actions || children ? (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                useFlexGap
                sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}
              >
                {actions}
                {children}
              </Stack>
            </Box>
          ) : null}
          {helper ? (
            <Typography color="text.secondary" variant="body2" sx={{ textAlign: 'center' }}>
              {helper}
            </Typography>
          ) : null}
        </Stack>
      </Container>
    </Box>
  );
}

export function ErrorFallback({
  title,
  message,
  illustration = '/assets/error.svg',
  illustrationAlt = '',
  primaryAction,
  secondaryAction,
  helper,
  component = 'main',
}) {
  const hasActions = Boolean(primaryAction?.label || secondaryAction?.label);

  return (
    <ErrorFallbackLayout
      title={title}
      message={message}
      illustration={illustration}
      illustrationAlt={illustrationAlt}
      helper={helper}
      component={component}
      actions={
        hasActions ? (
          <>
            <FallbackAction action={primaryAction} variant="contained" />
            <FallbackAction action={secondaryAction} variant={primaryAction?.label ? 'outlined' : 'contained'} />
          </>
        ) : null
      }
    />
  );
}
