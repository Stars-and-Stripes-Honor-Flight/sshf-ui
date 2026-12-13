'use client';

import * as React from 'react';
import Stack from '@mui/material/Stack';

/** Single toolbar row at md+, wrapping to two rows below. */
export function GridToolbar({ label = 'Grid toolbar', children, sx }) {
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
        px: { xs: 1.5, md: 2 },
        py: 1,
        ...sx,
      }}
    >
      {children}
    </Stack>
  );
}
