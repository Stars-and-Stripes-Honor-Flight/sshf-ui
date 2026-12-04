'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const actionButtonSx = {
  minHeight: { xs: '44px', md: '40px' },
  minWidth: { xs: '44px', md: '40px' },
};

export function ErrorState({
  title,
  message,
  actionLabel,
  onAction,
  actionDisabled = false,
  secondaryActionLabel,
  onSecondaryAction,
  secondaryActionDisabled = false,
}) {
  const titleId = React.useId();
  const messageId = React.useId();
  const labelledBy = title ? `${titleId} ${messageId}` : messageId;

  return (
    <Alert
      severity="error"
      role="alert"
      aria-labelledby={labelledBy}
      sx={{ alignItems: 'flex-start', width: '100%' }}
    >
      {title ? (
        <AlertTitle>
          <Typography component="h6" role="heading" id={titleId} variant="subtitle1" sx={{ fontWeight: 700, m: 0 }}>
            {title}
          </Typography>
        </AlertTitle>
      ) : null}
      <Typography id={messageId} variant="body2">
        {message}
      </Typography>
      {onAction || onSecondaryAction ? (
        <Box sx={{ mt: 1 }}>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {onAction && actionLabel ? (
              <Button
                size="small"
                variant="text"
                disabled={actionDisabled}
                aria-busy={actionDisabled || undefined}
                onClick={onAction}
                sx={actionButtonSx}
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
                {actionLabel}
              </Button>
            ) : null}
            {onSecondaryAction && secondaryActionLabel ? (
              <Button
                size="small"
                variant="text"
                disabled={secondaryActionDisabled}
                onClick={onSecondaryAction}
                sx={actionButtonSx}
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
