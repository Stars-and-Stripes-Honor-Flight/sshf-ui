'use client';

import * as React from 'react';
import Stack from '@mui/material/Stack';

/** Single toolbar row at md+, wrapping to two rows below. */
export function GridToolbar({ label = 'Grid toolbar', children }) {
  return (
    <Stack
      role="toolbar"
      aria-label={label}
      direction={{ xs: 'column', md: 'row' }}
      spacing={1.5}
      useFlexGap
      sx={{
        alignItems: { xs: 'stretch', md: 'center' },
        flexWrap: 'wrap',
        p: { xs: 1.5, md: 2 },
        rowGap: 1.5,
      }}
    >
      {children}
    </Stack>
  );
}
