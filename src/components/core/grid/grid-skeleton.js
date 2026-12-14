'use client';

import * as React from 'react';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';

/** Loading placeholder. Exposes a progressbar so the empty state is not announced yet. */
export function GridSkeleton({ rows = 6, label = 'Loading' }) {
  return (
    <Stack spacing={1.25} role="progressbar" aria-label={label} aria-busy="true" sx={{ p: 2 }}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} variant="rounded" height={48} />
      ))}
    </Stack>
  );
}
