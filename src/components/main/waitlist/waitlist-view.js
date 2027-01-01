'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TablePagination from '@mui/material/TablePagination';

import { api } from '@/lib/api';
import { reportApiError } from '@/lib/api-error';
import { useGridControls } from '@/hooks/use-grid-controls';
import { DataTable } from '@/components/core/data-table';
import { AccessDenied } from '@/components/core/access-denied';
import { ErrorState } from '@/components/core/error-state';
import { GridSegmentedToggle } from '@/components/core/grid';
import { GridCardList } from '@/components/core/grid/grid-card-list';
import { GridChrome } from '@/components/core/grid/grid-chrome';
import { GridEmptyState } from '@/components/core/grid/grid-empty-state';
import { GridFilterSelect } from '@/components/core/grid/grid-filter-select';
import { GridFiltersButton } from '@/components/core/grid/grid-filters-button';
import { GridFiltersSheet } from '@/components/core/grid/grid-filters-sheet';
import { GridResultStrip } from '@/components/core/grid/grid-result-strip';
import { GridSearchField } from '@/components/core/grid/grid-search-field';
import { GridShell } from '@/components/core/grid/grid-shell';
import { GridSkeleton } from '@/components/core/grid/grid-skeleton';
import { GridToolbar } from '@/components/core/grid/grid-toolbar';
import { useGridCompact } from '@/components/core/grid/use-grid-compact';
import {
  countWaitlistActiveFilters,
  WAITLIST_CONFLICT_OPTIONS,
  WAITLIST_GRID_CONTROLS,
  WAITLIST_PAGE_SIZE,
  WAITLIST_STATUS_OPTIONS,
  waitlistConflictLabel,
  waitlistHasActiveFilters,
  waitlistStatusLabel,
} from '@/components/main/waitlist/waitlist-controls';
import { waitlistTableColumns } from '@/components/main/waitlist/waitlist-item';
import { WaitlistMobileCard } from '@/components/main/waitlist/waitlist-mobile-card';
import { WaitlistPaginationActions } from '@/components/main/waitlist/waitlist-pagination-actions';

const WAITLIST_PAGINATION_ACTION_SLOT_PROPS = {
  actions: {
    previousButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
    nextButton: { sx: { '--IconButton-size': { xs: '44px', md: '40px' } } },
  },
};

function displayedRange(page, rowsPerPage, count) {
  if (count === 0) {
    return { from: 0, to: 0 };
  }
  const from = page * rowsPerPage + 1;
  const to = count === -1 ? (page + 1) * rowsPerPage : Math.min(count, (page + 1) * rowsPerPage);
  return { from, to };
}

function buildFilterEmptyMessage({ waitlistType, q, vet_type, group, status }) {
  const parts = [];
  const trimmedQ = q?.trim();
  if (trimmedQ) {
    parts.push(`last name starting with “${trimmedQ}”`);
  }
  if (waitlistType === 'veterans' && vet_type) {
    parts.push(`conflict ${waitlistConflictLabel(vet_type)}`);
  }
  if (waitlistType === 'veterans' && group) {
    parts.push(`group ${group}`);
  }
  if (status) {
    parts.push(`status ${waitlistStatusLabel(status)}`);
  }
  if (parts.length === 0) {
    return null;
  }
  const noun = waitlistType === 'guardians' ? 'guardians' : 'veterans';
  if (parts.length === 1) {
    return `No ${noun} match ${parts[0]}.`;
  }
  const tail = parts.pop();
  return `No ${noun} match ${parts.join(', ')} and ${tail}.`;
}

function WaitlistTablePagination(tablePaginationProps) {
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
        slotProps={WAITLIST_PAGINATION_ACTION_SLOT_PROPS}
        {...tablePaginationProps}
      />
    </Box>
  );
}

export function WaitlistView({ onReloadReady }) {
  const isCompact = useGridCompact();
  const searchInputRef = React.useRef(null);
  const filtersButtonRef = React.useRef(null);
  const waitlistRequestSeqRef = React.useRef(0);
  const { values, setValues } = useGridControls({
    schema: WAITLIST_GRID_CONTROLS,
    pathname: '/waitlist',
  });

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [entries, setEntries] = React.useState([]);
  const [totalRows, setTotalRows] = React.useState(0);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [groupOptions, setGroupOptions] = React.useState([{ value: '', label: 'All groups' }]);

  const waitlistType = values.type === 'guardians' ? 'guardians' : 'veterans';
  const currentPage = values.page;
  const offset = currentPage * WAITLIST_PAGE_SIZE;
  const lastname = values.q?.trim() || '';
  const vetType = waitlistType === 'veterans' ? values.vet_type || '' : '';
  const group = waitlistType === 'veterans' ? values.group || '' : '';
  const status = values.status || '';

  const handleTypeChange = (_event, newType) => {
    if (!newType) {
      return;
    }
    if (newType === 'guardians') {
      setValues({ type: newType, page: 0, vet_type: '', group: '' });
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

  const handleClearFilters = React.useCallback(() => {
    setValues({ q: '', vet_type: '', group: '', status: '', page: 0 });
    searchInputRef.current?.focus();
  }, [setValues]);

  const waitlistRequest = React.useMemo(() => {
    const request = {
      type: waitlistType,
      offset,
      limit: WAITLIST_PAGE_SIZE,
    };
    if (lastname) {
      request.lastname = lastname;
    }
    if (vetType) {
      request.vet_type = vetType;
    }
    if (group) {
      request.group = group;
    }
    if (status) {
      request.status = status;
    }
    return request;
  }, [waitlistType, offset, lastname, vetType, group, status]);

  const loadWaitlist = React.useCallback(async () => {
    const requestSeq = ++waitlistRequestSeqRef.current;
    try {
      setIsLoading(true);

      const response = await api.getWaitlist(waitlistRequest);
      if (requestSeq !== waitlistRequestSeqRef.current) {
        return;
      }

      const pageEntries = Array.isArray(response) ? response : response.rows || [];
      setError(null);
      setEntries(pageEntries);

      if (!Array.isArray(response) && response.total_rows != null) {
        setTotalRows(response.total_rows);
      } else if (Array.isArray(response)) {
        const hasMoreGuess = pageEntries.length >= WAITLIST_PAGE_SIZE;
        setTotalRows(hasMoreGuess ? offset + WAITLIST_PAGE_SIZE + 1 : offset + pageEntries.length);
      } else {
        const hasMore = Boolean(response.has_more);
        if (hasMore) {
          setTotalRows(offset + WAITLIST_PAGE_SIZE + 1);
        } else {
          setTotalRows(offset + pageEntries.length);
        }
      }
    } catch (err) {
      if (requestSeq !== waitlistRequestSeqRef.current) {
        return;
      }
      setError({
        status: err.status,
        message: "Couldn't load the waitlist.",
      });
      setEntries([]);
      setTotalRows(0);
    } finally {
      if (requestSeq === waitlistRequestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [waitlistRequest, offset]);

  React.useEffect(() => {
    loadWaitlist();
  }, [loadWaitlist]);

  React.useEffect(() => {
    onReloadReady?.(loadWaitlist);
  }, [loadWaitlist, onReloadReady]);

  React.useEffect(() => {
    if (waitlistType !== 'veterans') {
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const groups = await api.getWaitlistVeteranGroups();
        if (cancelled) {
          return;
        }
        const options = [{ value: '', label: 'All groups' }];
        for (const entry of Array.isArray(groups) ? groups : []) {
          const groupName = typeof entry === 'string' ? entry : entry?.group;
          if (groupName) {
            options.push({ value: groupName, label: groupName });
          }
        }
        setGroupOptions(options);
      } catch (err) {
        if (!cancelled) {
          setGroupOptions([{ value: '', label: 'All groups' }]);
          reportApiError(err, "Couldn't load veteran groups. Try again.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [waitlistType]);

  const hasActiveFilters = waitlistHasActiveFilters({ q: values.q, vet_type: vetType, group, status });
  const filterCount = countWaitlistActiveFilters({
    waitlistType,
    q: values.q,
    vet_type: vetType,
    group,
    status,
  });

  const noun = waitlistType === 'guardians' ? 'guardians' : 'veterans';
  const { from, to } = displayedRange(currentPage, WAITLIST_PAGE_SIZE, totalRows);
  const countLabel = totalRows === 0 ? `Showing 0 of 0 ${noun}` : `Showing ${from}–${to} of ${totalRows} ${noun}`;

  const chips = React.useMemo(() => {
    const next = [];
    const trimmedQ = values.q?.trim();
    if (trimmedQ) {
      next.push({
        id: 'q',
        label: `Last name: ${trimmedQ}`,
        onRemove: () => setValues({ q: '', page: 0 }),
      });
    }
    if (waitlistType === 'veterans' && vetType) {
      next.push({
        id: 'vet_type',
        label: `Conflict: ${waitlistConflictLabel(vetType)}`,
        onRemove: () => setValues({ vet_type: '', page: 0 }),
      });
    }
    if (waitlistType === 'veterans' && group) {
      next.push({
        id: 'group',
        label: `Group: ${group}`,
        onRemove: () => setValues({ group: '', page: 0 }),
      });
    }
    if (status) {
      next.push({
        id: 'status',
        label: `Status: ${waitlistStatusLabel(status)}`,
        onRemove: () => setValues({ status: '', page: 0 }),
      });
    }
    return next;
  }, [values.q, waitlistType, vetType, group, status, setValues]);

  const filterFields = (
    <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
      {waitlistType === 'veterans' ? (
        <>
          <GridFilterSelect
            label="Conflict"
            value={vetType}
            options={WAITLIST_CONFLICT_OPTIONS}
            onChange={(value) => setValues({ vet_type: value, page: 0 })}
            minWidth={160}
            displayValue={(selected) => waitlistConflictLabel(selected) || 'All conflicts'}
          />
          <GridFilterSelect
            label="Group"
            value={group}
            options={groupOptions}
            onChange={(value) => setValues({ group: value, page: 0 })}
            minWidth={140}
            displayValue={(selected) => selected || 'All groups'}
          />
        </>
      ) : null}
      <GridFilterSelect
        label="Status"
        value={status}
        options={WAITLIST_STATUS_OPTIONS}
        onChange={(value) => setValues({ status: value, page: 0 })}
        minWidth={168}
        displayValue={(selected) => waitlistStatusLabel(selected) || 'All statuses'}
      />
    </Stack>
  );

  const showPagination = !isLoading && !error && (totalRows > 0 || currentPage > 0);
  const filterEmptyMessage = buildFilterEmptyMessage({
    waitlistType,
    q: values.q,
    vet_type: vetType,
    group,
    status,
  });
  const showFilterEmpty = !isLoading && !error && entries.length === 0 && hasActiveFilters && filterEmptyMessage;
  const showGenericEmpty = !isLoading && !error && entries.length === 0 && !hasActiveFilters;

  const tablePaginationProps = {
    count: totalRows,
    onPageChange: handlePageChange,
    onRowsPerPageChange: handleRowsPerPageChange,
    page: currentPage,
    rowsPerPage: WAITLIST_PAGE_SIZE,
    rowsPerPageOptions: [WAITLIST_PAGE_SIZE],
    labelDisplayedRows: ({ from: pageFrom, to: pageTo }) => `${pageFrom}\u2013${pageTo}`,
  };

  const tableRows = entries.map((entry, index) => ({
    id: `${waitlistType}-${entry.id}-${index}`,
    entry,
    position: entry.position ?? offset + index + 1,
  }));

  return (
    <GridShell>
      <Stack spacing={0}>
        <GridChrome>
          <Stack spacing={1} sx={{ width: '100%' }}>
            <GridToolbar label="Waitlist" sx={{ flexWrap: 'wrap', width: '100%' }}>
              <Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
                <GridSearchField
                  inputRef={searchInputRef}
                  label="Last name starts with"
                  placeholder="Last name starts with"
                  value={values.q || ''}
                  onChange={(value) => setValues({ q: value, page: 0 })}
                />
              </Box>
              <GridSegmentedToggle
                label="Waitlist type"
                value={waitlistType}
                onChange={handleTypeChange}
                options={[
                  { value: 'veterans', label: 'Veterans' },
                  { value: 'guardians', label: 'Guardians' },
                ]}
              />
              {isCompact ? (
                <GridFiltersButton
                  ref={filtersButtonRef}
                  count={filterCount}
                  open={filtersOpen}
                  onClick={() => setFiltersOpen(true)}
                />
              ) : (
                filterFields
              )}
            </GridToolbar>
            {!error && !isLoading ? (
              <GridResultStrip
                countLabel={countLabel}
                chips={chips}
                showClear={hasActiveFilters}
                onClear={handleClearFilters}
                searchInputRef={searchInputRef}
                clearLabel="Clear filters"
              />
            ) : null}
          </Stack>
          {showPagination ? (
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1}
              sx={{ alignItems: { md: 'center' }, justifyContent: 'flex-end' }}
            >
              <WaitlistTablePagination {...tablePaginationProps} />
            </Stack>
          ) : null}
        </GridChrome>

        {isCompact ? (
          <GridFiltersSheet
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            onApply={() => setFiltersOpen(false)}
            title="Filters"
            compactPresentation="sheet"
            returnFocusRef={filtersButtonRef}
          >
            {filterFields}
          </GridFiltersSheet>
        ) : null}

        {error?.status === 403 ? (
          <Box sx={{ p: 2 }}>
            <AccessDenied compact />
          </Box>
        ) : error ? (
          <Box sx={{ p: 2 }}>
            <ErrorState
              message="Couldn't load the waitlist."
              actionLabel="Try again"
              onAction={error.status !== 404 ? loadWaitlist : undefined}
              actionDisabled={isLoading}
            />
          </Box>
        ) : null}

        {isLoading ? (
          <GridSkeleton label="Loading waitlist" />
        ) : error ? null : showFilterEmpty ? (
          <GridEmptyState message={filterEmptyMessage} actionLabel="Clear filters" onAction={handleClearFilters} />
        ) : showGenericEmpty ? (
          <GridEmptyState message={`No ${noun} on waitlist.`} />
        ) : isCompact ? (
          <GridCardList label={`${noun} waitlist`}>
            {entries.map((entry, index) => (
              <WaitlistMobileCard
                key={`${waitlistType}-${entry.id}-${index}`}
                entry={entry}
                type={waitlistType}
                position={entry.position ?? offset + index + 1}
              />
            ))}
          </GridCardList>
        ) : (
          <DataTable
            columns={waitlistTableColumns(waitlistType)}
            hover
            rows={tableRows}
            stickyTop
            sx={{ width: '100%', tableLayout: 'fixed' }}
          />
        )}

        {showPagination ? <WaitlistTablePagination {...tablePaginationProps} /> : null}
      </Stack>
    </GridShell>
  );
}
