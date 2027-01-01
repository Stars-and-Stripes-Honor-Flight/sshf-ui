'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { ArrowClockwise as ArrowClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowClockwise';

import { RouterButton } from '@/components/core/router-link';
import { honorFlightBlue } from '@/styles/theme/colors';

const actionButtonSx = {
  minHeight: 'var(--Control-height)',
  minWidth: 'var(--Control-height)',
};

const compactActionButtonSx = {
  minHeight: { xs: '44px', md: '40px' },
  minWidth: { xs: '44px', md: '40px' },
};

const DARK_OUTLINED_PRIMARY = honorFlightBlue[300];

const outlinedDarkSx = {
  '.dark &': {
    color: DARK_OUTLINED_PRIMARY,
    borderColor: alpha(DARK_OUTLINED_PRIMARY, 0.7),
  },
};

function IllustratedAction({ action, variant }) {
  if (!action?.label) {
    return null;
  }

  const outlinedSx = variant === 'outlined' ? outlinedDarkSx : undefined;
  const startIcon = action.icon === 'retry' ? <ArrowClockwiseIcon size={18} aria-hidden /> : action.icon || undefined;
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

function IllustratedErrorState({
  title,
  message,
  illustration = '/assets/error.svg',
  illustrationAlt = '',
  helper,
  actions,
  children,
  component = 'main',
  announce = false,
  primaryAction,
  secondaryAction,
  titleRef,
  titleTabIndex,
}) {
  const localHeadingRef = React.useRef(null);
  const headingRef = titleRef ?? localHeadingRef;
  const hasBuiltActions = Boolean(primaryAction?.label || secondaryAction?.label);
  const resolvedActions =
    actions ??
    (hasBuiltActions ? (
      <>
        <IllustratedAction action={primaryAction} variant="contained" />
        <IllustratedAction action={secondaryAction} variant={primaryAction?.label ? 'outlined' : 'contained'} />
      </>
    ) : null);

  React.useEffect(() => {
    if (announce) {
      headingRef.current?.focus();
    }
  }, [announce]);

  const copy = (
    <Stack spacing={1} sx={{ textAlign: 'center' }}>
      {title ? (
        <Typography
          variant="h4"
          tabIndex={titleTabIndex ?? (announce ? -1 : undefined)}
          ref={headingRef}
        >
          {title}
        </Typography>
      ) : null}
      {message ? <Typography color="text.secondary">{message}</Typography> : null}
    </Stack>
  );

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
          {announce ? <Box role="alert">{copy}</Box> : copy}
          {resolvedActions || children ? (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                useFlexGap
                sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}
              >
                {resolvedActions}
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

export function ErrorState({
  title,
  message,
  helper,
  actionLabel,
  onAction,
  actionHref,
  actionDisabled = false,
  secondaryActionLabel,
  onSecondaryAction,
  secondaryActionDisabled = false,
  severity = 'error',
  autoFocusTitle = false,
  titleRef,
  illustrated = false,
  illustration,
  illustrationAlt,
  actions,
  children,
  component,
  announce = false,
  primaryAction,
  secondaryAction,
  titleTabIndex,
}) {
  const titleId = React.useId();
  const messageId = React.useId();
  const helperId = React.useId();
  const localTitleRef = React.useRef(null);
  const headingRef = titleRef ?? localTitleRef;
  const labelledBy = [title ? titleId : null, messageId, helper ? helperId : null].filter(Boolean).join(' ');
  const showPrimary = Boolean(actionLabel && (onAction || actionHref));

  React.useEffect(() => {
    if (autoFocusTitle) {
      headingRef.current?.focus();
    }
  }, [autoFocusTitle, headingRef]);

  if (illustrated) {
    return (
      <IllustratedErrorState
        title={title}
        message={message}
        illustration={illustration}
        illustrationAlt={illustrationAlt}
        helper={helper}
        actions={actions}
        component={component}
        announce={announce}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        titleRef={titleRef}
        titleTabIndex={titleTabIndex}
      >
        {children}
      </IllustratedErrorState>
    );
  }

  return (
    <Alert
      severity={severity}
      role="alert"
      aria-labelledby={labelledBy}
      sx={{ alignItems: 'flex-start', width: '100%' }}
    >
      {title ? (
        <AlertTitle>
          <Typography
            component="h6"
            role="heading"
            id={titleId}
            variant="subtitle1"
            ref={headingRef}
            tabIndex={autoFocusTitle ? -1 : undefined}
            sx={{ fontWeight: 700, m: 0 }}
          >
            {title}
          </Typography>
        </AlertTitle>
      ) : null}
      <Typography id={messageId} variant="body2">
        {message}
      </Typography>
      {helper ? (
        <Typography id={helperId} variant="body2" sx={{ mt: 1 }}>
          {helper}
        </Typography>
      ) : null}
      {showPrimary || onSecondaryAction ? (
        <Box sx={{ mt: 1 }}>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {showPrimary && actionHref ? (
              <RouterButton href={actionHref} size="small" variant="text" sx={compactActionButtonSx}>
                {actionLabel}
              </RouterButton>
            ) : null}
            {showPrimary && !actionHref ? (
              <Button
                size="small"
                variant="text"
                aria-disabled={actionDisabled || undefined}
                aria-busy={actionDisabled || undefined}
                onClick={actionDisabled ? undefined : onAction}
                sx={compactActionButtonSx}
                onKeyDown={(event) => {
                  if (actionDisabled) {
                    return;
                  }
                  if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Space') {
                    event.preventDefault();
                    onAction();
                  }
                }}
              >
                {actionDisabled ? 'Retrying…' : actionLabel}
              </Button>
            ) : null}
            {onSecondaryAction && secondaryActionLabel ? (
              <Button
                size="small"
                variant="text"
                aria-disabled={secondaryActionDisabled || undefined}
                onClick={secondaryActionDisabled ? undefined : onSecondaryAction}
                sx={compactActionButtonSx}
                onKeyDown={(event) => {
                  if (secondaryActionDisabled) {
                    return;
                  }
                  if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Space') {
                    event.preventDefault();
                    onSecondaryAction();
                  }
                }}
              >
                {secondaryActionLabel}
              </Button>
            ) : null}
          </Stack>
        </Box>
      ) : null}
    </Alert>
  );
}
