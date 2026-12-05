'use client'

import * as React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import TablePagination from '@mui/material/TablePagination';
import { useMediaQuery, useTheme } from '@mui/material';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { WaitlistTypeFilter } from '@/components/main/waitlist/waitlist-type-filter';
import { WaitlistFutureStatusActivate } from '@/components/main/waitlist/waitlist-future-status-activate';
import { WaitlistItem } from '@/components/main/waitlist/waitlist-item';
import { WaitlistMobileCard } from '@/components/main/waitlist/waitlist-mobile-card';
import { ErrorState } from '@/components/core/error-state';
import { EmptyState } from '@/components/core/empty-state';

const DEFAULT_PAGE_SIZE = 100;

const WAITLIST_PAGINATION_ACTION_SLOT_PROPS = {
  actions: {
    previousButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
    nextButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
  },
};

function WaitlistTablePagination({ isMobile, ...tablePaginationProps }) {
  return (
    <Box sx={{ p: isMobile ? 1 : 0 }}>
      <TablePagination
        component="div"
        slotProps={WAITLIST_PAGINATION_ACTION_SLOT_PROPS}
        {...tablePaginationProps}
      />
    </Box>
  );
}

function parseWaitlistPage(pageParam) {
  if (pageParam == null || pageParam === '') {
    return 0;
  }
  const parsed = Number.parseInt(pageParam, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

export function WaitlistView() {
  const { can } = usePermissions();
  const canManageFlights = can(PERMISSIONS.FLIGHTS_MANAGE);
  const searchParams = useSearchParams();
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [entries, setEntries] = React.useState([]);
  const [totalRows, setTotalRows] = React.useState(0);

  const waitlistType = searchParams.get('type') || 'veterans';
  const pageParam = searchParams.get('page');
  const currentPage = parseWaitlistPage(pageParam);
  const offset = currentPage * DEFAULT_PAGE_SIZE;

  const handleTypeChange = (newType) => {
    const params = new URLSearchParams(window.location.search);
    params.set('type', newType);
    params.set('page', '0');
    const newUrl = params.toString() ? `?${params.toString()}` : '/waitlist';
    router.replace(newUrl, { scroll: false });
  };

  const handlePageChange = (event, newPage) => {
    const params = new URLSearchParams(window.location.search);
    params.set('page', newPage.toString());
    const newUrl = params.toString() ? `?${params.toString()}` : '/waitlist';
    router.replace(newUrl, { scroll: false });
  };

  const handleRowsPerPageChange = (event) => {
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

      let allResults = Array.isArray(response) ? response : (response.rows || []);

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

  const showPagination = !isLoading && !error && (entries.length > 0 || currentPage > 0);

  const tablePaginationProps = {
    count: totalRows,
    onPageChange: handlePageChange,
    onRowsPerPageChange: handleRowsPerPageChange,
    page: currentPage,
    rowsPerPage: DEFAULT_PAGE_SIZE,
    rowsPerPageOptions: [DEFAULT_PAGE_SIZE],
    labelDisplayedRows: ({ from, to }) => `${from}–${to}`,
  };

  return (
    <Stack spacing={2}>
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <WaitlistTypeFilter value={waitlistType} onChange={handleTypeChange} />
          {canManageFlights ? (
            <WaitlistFutureStatusActivate onActivated={loadWaitlist} />
          ) : null}
        </Stack>
      </Box>

      {showPagination ? (
        <WaitlistTablePagination isMobile={isMobile} {...tablePaginationProps} />
      ) : null}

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
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? null : entries.length === 0 ? (
        <EmptyState message={`No ${waitlistType} on waitlist.`} />
      ) : isMobile ? (
        // Mobile Card View
        <Stack spacing={2} sx={{ p: 2 }}>
          {entries.map((entry, index) => (
            <WaitlistMobileCard
              key={`${waitlistType}-${entry.id}-${index}`}
              entry={entry}
              type={waitlistType}
              position={offset + index + 1}
            />
          ))}
        </Stack>
      ) : (
        // Desktop Table View
        <>
          <Card>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600, width: '60px' }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Age</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Birth Date</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>City</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Application Date</TableCell>
                  {waitlistType === 'veterans' ? (
                    <>
                      <TableCell sx={{ fontWeight: 600 }}>Conflict</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Flight Group</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Guardian</TableCell>
                    </>
                  ) : (
                    <TableCell sx={{ fontWeight: 600 }}>Veteran(s)</TableCell>
                  )}
                  <TableCell sx={{ fontWeight: 600 }}>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {entries.map((entry, index) => (
                  <WaitlistItem
                    key={`${waitlistType}-${entry.id}-${index}`}
                    entry={entry}
                    type={waitlistType}
                    position={offset + index + 1}
                  />
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      {showPagination ? (
        <WaitlistTablePagination isMobile={isMobile} {...tablePaginationProps} />
      ) : null}
    </Stack>
  );
}
