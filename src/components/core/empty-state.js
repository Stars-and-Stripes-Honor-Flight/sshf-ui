'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export function EmptyState({ message, actionLabel, onAction }) {
  const messageId = React.useId();

  return (
    <Box
      role="status"
      aria-labelledby={messageId}
      sx={{ p: 3, textAlign: 'center', width: '100%' }}
    >
      <Stack spacing={1} alignItems="center">
        <Typography id={messageId} color="text.secondary" variant="body2">
          {message}
        </Typography>
        {onAction && actionLabel ? (
          <Button
            size="small"
            variant="text"
            onClick={onAction}
            sx={{
              minHeight: { xs: '44px', md: '40px' },
              minWidth: { xs: '44px', md: '40px' },
            }}
            onKeyDown={(event) => {
              if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Space') {
                event.preventDefault();
                onAction();
              }
            }}
          >
            {actionLabel}
          </Button>
        ) : null}
      </Stack>
    </Box>
  );
}
