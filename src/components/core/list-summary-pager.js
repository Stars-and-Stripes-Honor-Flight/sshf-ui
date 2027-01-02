'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';

function rowSx(theme) {
  return {
    alignItems: { xs: 'stretch', md: 'center' },
    justifyContent: { md: 'space-between' },
    width: '100%',
  };
}

/**
 * List chrome row: summary on the left and pagination on the right at `md+`, stacked on `xs`.
 *
 * @param {object} props
 * @param {React.ReactNode} props.summary Result count, chips, or loading copy.
 * @param {React.ReactNode} [props.pagination] Top pager (omit when hidden).
 * @param {object|array} [props.sx] Extra row `Stack` sx.
 */
export function ListSummaryPager({ summary, pagination, sx }) {
  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      spacing={1}
      useFlexGap
      sx={[(theme) => rowSx(theme), ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}
    >
      <Box sx={{ flex: { md: '1 1 auto' }, minWidth: 0 }}>{summary}</Box>
      {pagination ? (
        <Box sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', md: 'center' } }}>{pagination}</Box>
      ) : null}
    </Stack>
  );
}