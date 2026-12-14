'use client';

import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';

/**
 * True below the grid card breakpoint (900px).
 * `down('md')` is max-width 899.95px. The innerWidth check matches DataTable
 * so a narrow viewport stays in the card layout even when matchMedia is stubbed
 * to a single answer.
 */
export function useGridCompact() {
  const theme = useTheme();
  const queryMatches = useMediaQuery(theme.breakpoints.down('md'));
  const narrowViewport = typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth <= 899;

  return queryMatches || narrowViewport;
}
