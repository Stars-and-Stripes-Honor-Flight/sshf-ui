'use client';

import Box from '@mui/material/Box';
import TablePagination from '@mui/material/TablePagination';

import { WaitlistPaginationActions } from '@/components/main/waitlist/waitlist-pagination-actions';

/** Shared list-grid page sizes. Waitlist and Activity APIs allow 1–100 rows. */
export const GRID_PAGE_SIZE_OPTIONS = [25, 50, 100];

const PAGINATION_SLOT_PROPS = {
  actions: {
    previousButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
    nextButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
  },
};

/**
 * Shared table pagination for list grids. Wraps MUI TablePagination and
 * WaitlistPaginationActions, and defaults rows-per-page to 25 / 50 / 100.
 */
export function GridPagination({ rowsPerPageOptions = GRID_PAGE_SIZE_OPTIONS, ...tablePaginationProps }) {
  return (
    <Box
      sx={{
        p: 0,
        '& .MuiTablePagination-toolbar': {
          minHeight: { xs: 44, md: 40 },
          height: { xs: 'auto', md: 40 },
          flexWrap: { xs: 'wrap', md: 'nowrap' },
          justifyContent: 'flex-end',
          gap: 1,
          px: { xs: 1, md: 0 },
          py: { xs: 0.5, md: 0 },
        },
        '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select': {
          fontSize: '0.875rem',
        },
      }}
    >
      <TablePagination
        component="div"
        ActionsComponent={WaitlistPaginationActions}
        slotProps={PAGINATION_SLOT_PROPS}
        rowsPerPageOptions={rowsPerPageOptions}
        {...tablePaginationProps}
      />
    </Box>
  );
}
