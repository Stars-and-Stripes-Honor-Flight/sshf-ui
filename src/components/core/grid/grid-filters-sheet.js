'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';

import { GRID_TOUCH_TARGET_SX } from '@/components/core/grid/grid-touch-targets';
import { useGridCompact } from '@/components/core/grid/use-grid-compact';

const sheetPaperSx = {
  m: 0,
  width: '100%',
  maxWidth: '100%',
  maxHeight: '85vh',
  borderTopLeftRadius: 16,
  borderTopRightRadius: 16,
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
};

/**
 * Extra filters. Below 900px this is a bottom sheet. At md and up it is a dialog.
 * Simple picks inside should apply immediately; Apply is optional.
 */
export function GridFiltersSheet({ open, onClose, title = 'Filters', children, onApply }) {
  const isCompact = useGridCompact();
  const titleId = React.useId();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby={titleId}
      slotProps={{
        paper: {
          'data-filters-presentation': isCompact ? 'sheet' : 'dialog',
          sx: isCompact ? sheetPaperSx : undefined,
        },
      }}
      sx={
        isCompact
          ? {
              '& .MuiDialog-container': { alignItems: 'flex-end' },
            }
          : undefined
      }
    >
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>{children}</DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Button type="button" onClick={onClose} sx={GRID_TOUCH_TARGET_SX}>
          Close
        </Button>
        {onApply ? (
          <Button type="button" variant="contained" onClick={onApply} sx={GRID_TOUCH_TARGET_SX}>
            Apply
          </Button>
        ) : null}
      </DialogActions>
    </Dialog>
  );
}
