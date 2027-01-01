'use client';

import * as React from 'react';

import { GRID_PAGE_SIZE_OPTIONS } from '@/components/core/grid/grid-pagination';

/**
 * Local rows-per-page state plus a pending page reset.
 * `router.replace` applies after the size change, so `effectivePage` is 0
 * until the URL page catches up. That keeps the first refetch on offset 0.
 *
 * @param {{ page: number, setValues: (updates: { page: number }) => void, defaultRowsPerPage: number }} options
 */
export function useGridPagination({ page, setValues, defaultRowsPerPage }) {
  const [rowsPerPage, setRowsPerPage] = React.useState(defaultRowsPerPage);
  const [pendingReset, setPendingReset] = React.useState(false);
  const resetFromPageRef = React.useRef(page);
  const effectivePage = pendingReset ? 0 : page;

  React.useEffect(() => {
    if (!pendingReset) {
      return;
    }
    if (page === 0 || page !== resetFromPageRef.current) {
      setPendingReset(false);
    }
  }, [page, pendingReset]);

  const handlePageChange = React.useCallback(
    (_event, newPage) => {
      if (pendingReset) {
        return;
      }
      setValues({ page: newPage });
    },
    [pendingReset, setValues]
  );

  const handleRowsPerPageChange = React.useCallback(
    (event) => {
      const nextSize = Number.parseInt(event.target.value, 10);
      if (!GRID_PAGE_SIZE_OPTIONS.includes(nextSize)) {
        return;
      }
      resetFromPageRef.current = page;
      setRowsPerPage(nextSize);
      setPendingReset(true);
      setValues({ page: 0 });
    },
    [page, setValues]
  );

  return {
    rowsPerPage,
    effectivePage,
    handlePageChange,
    handleRowsPerPageChange,
  };
}
