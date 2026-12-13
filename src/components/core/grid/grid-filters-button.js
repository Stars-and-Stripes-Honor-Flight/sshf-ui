'use client';

import * as React from 'react';
import Button from '@mui/material/Button';

import { GRID_TOOLBAR_CONTROL_SX } from '@/components/core/grid/grid-touch-targets';

/** Toolbar button that opens the filters sheet. 40px at md+, 44px below, 14px text. */
export function GridFiltersButton({ count = 0, onClick }) {
  return (
    <Button type="button" variant="outlined" onClick={onClick} aria-haspopup="dialog" sx={GRID_TOOLBAR_CONTROL_SX}>
      {`Filters (${count})`}
    </Button>
  );
}
