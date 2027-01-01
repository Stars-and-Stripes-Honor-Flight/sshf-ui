'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TablePagination from '@mui/material/TablePagination';

import { api } from '@/lib/api';
import { useGridControls } from '@/hooks/use-grid-controls';
import { DataTable } from '@/components/core/data-table';
import { AccessDenied } from '@/components/core/access-denied';
import { ErrorState } from '@/components/core/error-state';
import { GridCardList } from '@/components/core/grid/grid-card-list';
import { GridChrome } from '@/components/core/grid/grid-chrome';
import { GridEmptyState } from '@/components/core/grid/grid-empty-state';
import { GridResultStrip } from '@/components/core/grid/grid-result-strip';
import { GridShell } from '@/components/core/grid/grid-shell';
import { GridSkeleton } from '@/components/core/grid/grid-skeleton';
import { GridToolbar } from '@/components/core/grid/grid-toolbar';
import { useGridCompact } from '@/components/core/grid/use-grid-compact';
import { activityTableColumns } from '@/components/main/activity/activity-columns';
import { ActivityMobileCard } from '@/components/main/activity/activity-mobile-card';
import { ActivityTypeFilter } from '@/components/main/activity/activity-type-filter';
import { WaitlistPaginationActions } from '@/components/main/waitlist/waitlist-pagination-actions';

const DEFAULT_PAGE_SIZE = 20;

const ACTIVITY_CONTROLS = {
  type: { defaultValue: 'modified' },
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

const PAGINATION_SLOT_PROPS = {
  actions: {
    previousButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
    nextButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
  },
};

function displayedRange(page, rowsPerPage, count) {
  const from = count === 0 ? 0 : page * rowsPerPage + 1;
  const to = count === -1 ? (page + 1) * rowsPerPage : Math.min(count, (page + 1) * rowsPerPage);
  return `${from}\u2013${to}`;
}

function ActivityTablePagination(tablePaginationProps) {
  return (
    <Box
      sx={{
        p: 0,
        '& .MuiTablePagination-toolbar': {
          minHeight: { xs: 44, md: 40 },
          height: { xs: 44, md: 40 },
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
        {...tablePaginationProps}
      />
    </Box>
  );
}

export function ActivityList() {
  const isCompact = useGridCompact();
  const { values, setValues, clear } = useGridControls({
    schema: ACTIVITY_CONTROLS,
    pathname: '/activity',
  });

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [activities, setActivities] = React.useState([]);
  const [totalRows, setTotalRows] = React.useState(0);

  const activityType = values.type || 'modified';
  const currentPage = values.page;
  const offset = currentPage * DEFAULT_PAGE_SIZE;

  const handleTypeChange = (newType) => {
    setValues({ type: newType, page: 0 });
  };

  const handlePageChange = (_event, newPage) => {
    setValues({ page: newPage });
  };

  const loadActivities = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await api.getRecentActivity({
        type: activityType,
        offset,
        limit: DEFAULT_PAGE_SIZE + 1,
      });

      const allResults = Array.isArray(response) ? response : response.rows || [];
      const hasMorePages = allResults.length > DEFAULT_PAGE_SIZE;
      const pageActivities = allResults.slice(0, DEFAULT_PAGE_SIZE);
      setError(null);
      setActivities(pageActivities);

      if (!Array.isArray(response) && response.total_rows != null) {
        setTotalRows(response.total_rows);
      } else if (hasMorePages) {
        setTotalRows(offset + DEFAULT_PAGE_SIZE + 1);
      } else {
        setTotalRows(offset + pageActivities.length);
      }
    } catch (err) {
      setError({
        status: err.status,
        message: "Couldn't load recent activity.",
      });
      setActivities([]);
      setTotalRows(0);
    } finally {
      setIsLoading(false);
    }
  }, [activityType, offset]);

  React.useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const showPagination = !isLoading && !error && (activities.length > 0 || currentPage > 0);
  const rangeLabel = displayedRange(currentPage, DEFAULT_PAGE_SIZE, totalRows);
  const canRetry = error?.status !== 403 && error?.status !== 404;
  const hasActiveFilters = activityType !== 'modified' || currentPage > 0;

  const tablePaginationProps = {
    count: totalRows,
    onPageChange: handlePageChange,
    onRowsPerPageChange: () => {},
    page: currentPage,
    rowsPerPage: DEFAULT_PAGE_SIZE,
    rowsPerPageOptions: [DEFAULT_PAGE_SIZE],
    labelDisplayedRows: ({ from, to }) => `${from}\u2013${to}`,
  };

  const tableRows = activities.map((activity) => ({
    ...activity,
    id: activity.id,
  }));

  return (
    <GridShell>
      <Stack spacing={0}>
        <GridChrome>
          <GridToolbar label="Recent Activity">
            <ActivityTypeFilter value={activityType} onChange={handleTypeChange} />
          </GridToolbar>
          {showPagination ? (
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1}
              sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
            >
              <GridResultStrip countLabel={`Showing ${rangeLabel}`} />
              <ActivityTablePagination {...tablePaginationProps} />
            </Stack>
          ) : null}
        </GridChrome>

        {error?.status === 403 ? (
          <Box sx={{ p: 2 }}>
            <AccessDenied compact />
          </Box>
        ) : error ? (
          <Box sx={{ p: 2 }}>
            <ErrorState
              message="Couldn't load recent activity."
              actionLabel="Try again"
              onAction={canRetry ? loadActivities : undefined}
              actionDisabled={isLoading}
            />
          </Box>
        ) : null}

        {isLoading ? (
          <GridSkeleton label="Loading recent activity" />
        ) : error ? null : activities.length === 0 ? (
          <GridEmptyState
            message="No activities found."
            actionLabel={hasActiveFilters ? 'Clear' : undefined}
            onAction={hasActiveFilters ? clear : undefined}
          />
        ) : isCompact ? (
          <GridCardList label="Recent activity">
            {activities.map((activity) => (
              <ActivityMobileCard key={activity.id} activity={activity} viewType={activityType} />
            ))}
          </GridCardList>
        ) : (
          <DataTable
            columns={activityTableColumns(activityType)}
            hover
            rows={tableRows}
            stickyTop
            sx={{ width: '100%', tableLayout: 'fixed' }}
          />
        )}

        {showPagination ? <ActivityTablePagination {...tablePaginationProps} /> : null}
      </Stack>
    </GridShell>
  );
}