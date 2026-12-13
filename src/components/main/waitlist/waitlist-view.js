'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TablePagination from '@mui/material/TablePagination';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { api } from '@/lib/api';
import { useGridControls } from '@/hooks/use-grid-controls';
import { DataTable } from '@/components/core/data-table';
import { ErrorState } from '@/components/core/error-state';
import { GRID_DARK_ACCENT, GRID_DARK_ACCENT_TEXT } from '@/components/core/grid/grid-accent';
import { GridCardList } from '@/components/core/grid/grid-card-list';
import { GridChrome } from '@/components/core/grid/grid-chrome';
import { GridEmptyState } from '@/components/core/grid/grid-empty-state';
import { GridResultStrip } from '@/components/core/grid/grid-result-strip';
import { GridShell } from '@/components/core/grid/grid-shell';
import { GridSkeleton } from '@/components/core/grid/grid-skeleton';
import { GridToolbar } from '@/components/core/grid/grid-toolbar';
import { useGridCompact } from '@/components/core/grid/use-grid-compact';
import { waitlistTableColumns, useWaitlistNotesColumn } from '@/components/main/waitlist/waitlist-item';
import { WaitlistMobileCard } from '@/components/main/waitlist/waitlist-mobile-card';

const DEFAULT_PAGE_SIZE = 100;

const WAITLIST_CONTROLS = {
  type: { defaultValue: 'veterans' },
  page: {
    defaultValue: 0,
    parse(pageParam) {
      if (pageParam == null || pageParam === '') {
        return 0;
      }
      const parsed = Number.parseInt(pageParam, 10);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return 0;
      }
      return parsed;
    },
    serialize: (value) => String(value),
  },
};

const WAITLIST_PAGINATION_ACTION_SLOT_PROPS = {
  actions: {
    previousButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
    nextButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
  },
};

function segmentButtonSx(theme) {
  const isDark = theme.palette.mode === 'dark';
  return {
    minHeight: { xs: 44, md: 40 },
    px: 2.5,
    textTransform: 'none',
    fontWeight: 700,
    color: 'text.primary',
    '&.Mui-selected': {
      backgroundColor: isDark ? GRID_DARK_ACCENT : theme.palette.primary.main,
      color: isDark ? GRID_DARK_ACCENT_TEXT : theme.palette.primary.contrastText,
      '&:hover': {
        backgroundColor: isDark ? '#bfdbfe' : theme.palette.primary.dark,
      },
    },
  };
}

function displayedRange(page, rowsPerPage, count) {
  const from = count === 0 ? 0 : page * rowsPerPage + 1;
  const to = count === -1 ? (page + 1) * rowsPerPage : Math.min(count, (page + 1) * rowsPerPage);
  return `${from}\u2013${to}`;
}

function WaitlistTablePagination({ isCompact, ...tablePaginationProps }) {
  return (
    <Box sx={{ p: isCompact ? 1 : 0 }}>
      <TablePagination component="div" slotProps={WAITLIST_PAGINATION_ACTION_SLOT_PROPS} {...tablePaginationProps} />
    </Box>
  );
}

export function WaitlistView({ onReloadReady }) {
  const isCompact = useGridCompact();
  const showNotesColumn = useWaitlistNotesColumn();
  const { values, setValues } = useGridControls({
    schema: WAITLIST_CONTROLS,
    pathname: '/waitlist',
  });

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [entries, setEntries] = React.useState([]);
  const [totalRows, setTotalRows] = React.useState(0);

  const waitlistType = values.type === 'guardians' ? 'guardians' : 'veterans';
  const currentPage = values.page;
  const offset = currentPage * DEFAULT_PAGE_SIZE;

  const handleTypeChange = (_event, newType) => {
    if (!newType) {
      return;
    }
    setValues({ type: newType, page: 0 });
  };

  const handlePageChange = (_event, newPage) => {
    setValues({ page: newPage });
  };

  const handleRowsPerPageChange = () => {
    // Fixed page size for now
  };

  const waitlistRequest = React.useMemo(
    () => ({
      type: waitlistType,
      offset,
      limit: DEFAULT_PAGE_SIZE + 1,
    }),
    [waitlistType, offset]
  );

  const loadWaitlist = React.useCallback(async () => {
    try {
      setIsLoading(true);

      const response = await api.getWaitlist(waitlistRequest);

      const allResults = Array.isArray(response) ? response : response.rows || [];

      const hasMorePages = allResults.length > DEFAULT_PAGE_SIZE;
      const pageEntries = allResults.slice(0, DEFAULT_PAGE_SIZE);
      setError(null);
      setEntries(pageEntries);

      if (!Array.isArray(response) && response.total_rows != null) {
        setTotalRows(response.total_rows);
      } else if (hasMorePages) {
        setTotalRows(offset + DEFAULT_PAGE_SIZE + 1);
      } else if (Array.isArray(response)) {
        setTotalRows(offset + pageEntries.length);
      } else {
        setTotalRows(offset + pageEntries.length);
      }
    } catch (err) {
      setError({
        status: err.status,
        message: "Couldn't load the waitlist.",
      });
      setEntries([]);
      setTotalRows(0);
    } finally {
      setIsLoading(false);
    }
  }, [waitlistRequest, offset]);

  React.useEffect(() => {
    loadWaitlist();
  }, [loadWaitlist]);

  React.useEffect(() => {
    onReloadReady?.(loadWaitlist);
  }, [loadWaitlist, onReloadReady]);

  const showPagination = !isLoading && !error && (entries.length > 0 || currentPage > 0);
  const rangeLabel = displayedRange(currentPage, DEFAULT_PAGE_SIZE, totalRows);
  const noun = waitlistType === 'guardians' ? 'guardians' : 'veterans';

  const tablePaginationProps = {
    count: totalRows,
    onPageChange: handlePageChange,
    onRowsPerPageChange: handleRowsPerPageChange,
    page: currentPage,
    rowsPerPage: DEFAULT_PAGE_SIZE,
    rowsPerPageOptions: [DEFAULT_PAGE_SIZE],
    labelDisplayedRows: ({ from, to }) => `${from}\u2013${to}`,
  };

  const tableRows = entries.map((entry, index) => ({
    id: `${waitlistType}-${entry.id}-${index}`,
    entry,
    position: offset + index + 1,
  }));

  return (
    <GridShell>
      <Stack spacing={0}>
        <GridChrome>
          <GridToolbar label="Waitlist">
            <ToggleButtonGroup
              exclusive
              value={waitlistType}
              onChange={handleTypeChange}
              aria-label="Waitlist type"
              sx={{
                width: { xs: '100%', md: 'auto' },
                '& .MuiToggleButtonGroup-grouped': { flex: { xs: '1 1 0', md: '0 0 auto' } },
              }}
            >
              <ToggleButton value="veterans" aria-label="Veterans" sx={segmentButtonSx}>
                Veterans
              </ToggleButton>
              <ToggleButton value="guardians" aria-label="Guardians" sx={segmentButtonSx}>
                Guardians
              </ToggleButton>
            </ToggleButtonGroup>
          </GridToolbar>
          {showPagination ? (
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1}
              sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
            >
              <GridResultStrip countLabel={`Showing ${rangeLabel} ${noun}`} />
              <WaitlistTablePagination isCompact={isCompact} {...tablePaginationProps} />
            </Stack>
          ) : null}
        </GridChrome>

        {error ? (
          <Box sx={{ p: 2 }}>
            <ErrorState
              message="Couldn't load the waitlist."
              actionLabel="Try again"
              onAction={error.status !== 403 && error.status !== 404 ? loadWaitlist : undefined}
              actionDisabled={isLoading}
            />
          </Box>
        ) : null}

        {isLoading ? (
          <GridSkeleton label="Loading waitlist" />
        ) : error ? null : entries.length === 0 ? (
          <GridEmptyState message={`No ${waitlistType} on waitlist.`} />
        ) : isCompact ? (
          <GridCardList label={`${noun} waitlist`}>
            {entries.map((entry, index) => (
              <WaitlistMobileCard
                key={`${waitlistType}-${entry.id}-${index}`}
                entry={entry}
                type={waitlistType}
                position={offset + index + 1}
              />
            ))}
          </GridCardList>
        ) : (
          <DataTable
            columns={waitlistTableColumns(waitlistType, showNotesColumn)}
            hover
            rows={tableRows}
            stickyTop
            sx={{ width: '100%', tableLayout: 'fixed' }}
          />
        )}

        {showPagination ? <WaitlistTablePagination isCompact={isCompact} {...tablePaginationProps} /> : null}
      </Stack>
    </GridShell>
  );
}
