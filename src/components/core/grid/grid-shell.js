'use client';

import * as React from 'react';
import Box from '@mui/material/Box';

/** Wraps chrome and results so the chrome can publish `--GridChrome-height` to both. */
export function GridShell({ children }) {
  return (
    <Box
      data-grid-shell=""
      sx={{
        minWidth: 0,
        '& :focus-visible': {
          scrollMarginTop: 'calc(var(--AppHeader-height, 56px) + var(--GridChrome-height, 0px))',
        },
      }}
    >
      {children}
    </Box>
  );
}
