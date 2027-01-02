'use client';

import Box from '@mui/material/Box';
import TablePagination from '@mui/material/TablePagination';

import { GridPaginationActions } from '@/components/core/grid/grid-pagination-actions';
import { controls } from '@/styles/theme/controls';

/** Shared list-grid page sizes. Waitlist and Activity APIs allow 1–100 rows. */
export const GRID_PAGE_SIZE_OPTIONS = [25, 50, 100];

/**
 * Shared table pagination for list grids. Wraps MUI TablePagination and
 * GridPaginationActions, and defaults rows-per-page to 25 / 50 / 100.
 *
 * @param {object} props
 * @param {number} props.count - Total rows, or -1 when the total is unknown.
 * @param {number} props.page - Zero-based page index.
 * @param {number} props.rowsPerPage - Current page size.
 * @param {(event: unknown, page: number) => void} props.onPageChange
 * @param {(event: { target: { value: unknown } }) => void} props.onRowsPerPageChange
 * @param {number[]} [props.rowsPerPageOptions=GRID_PAGE_SIZE_OPTIONS]
 * @param {(info: { from: number, to: number, count: number, page: number }) => React.ReactNode} [props.labelDisplayedRows]
 */
export function GridPagination({ rowsPerPageOptions = GRID_PAGE_SIZE_OPTIONS, ...tablePaginationProps }) {
  return (
    <Box
      sx={(theme) => {
        const size = theme.controls ?? controls;
        return {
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
          '& .MuiTablePagination-spacer': {
            display: { xs: 'none', md: 'block' },
          },
          '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select': {
            fontSize: size.fontSize,
          },
          '& .MuiTablePagination-input': {
            minHeight: { xs: size.minTouchTarget, md: size.height },
            minWidth: { xs: size.minTouchTarget, md: size.height },
          },
        };
      }}
    >
      <TablePagination
        component="div"
        ActionsComponent={GridPaginationActions}
        rowsPerPageOptions={rowsPerPageOptions}
        {...tablePaginationProps}
      />
    </Box>
  );
}
