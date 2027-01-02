'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { api } from '@/lib/api';
import { reportApiError } from '@/lib/api-error';
import { useGridControls } from '@/hooks/use-grid-controls';
import { useGridPagination } from '@/hooks/use-grid-pagination';
import { useRequestSeq } from '@/hooks/use-request-seq';
import { DataTable } from '@/components/core/data-table';
import { AccessDenied } from '@/components/core/access-denied';
import { ErrorState } from '@/components/core/error-state';
import { GridPagination, GridSegmentedToggle } from '@/components/core/grid';
import { GridCardList } from '@/components/core/grid/grid-card-list';
import { GridChrome } from '@/components/core/grid/grid-chrome';
import { GridEmptyState } from '@/components/core/grid/grid-empty-state';
import { GridFilterSelect } from '@/components/core/grid/grid-filter-select';
import { GridFiltersButton } from '@/components/core/grid/grid-filters-button';
import { GridFiltersSheet } from '@/components/core/grid/grid-filters-sheet';
import { ListSummaryPager } from '@/components/core/list-summary-pager';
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
import {
  restoreWaitlistPaginationFocus,
  waitlistPaginationComboboxFromEvent,
} from '@/components/main/waitlist/waitlist-pagination-focus';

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

export function WaitlistView({ onReloadReady }) {
  const isCompact = useGridCompact();
  const searchInputRef = React.useRef(null);
  const filtersButtonRef = React.useRef(null);
  const { next: nextWaitlistRequest, isCurrent: isCurrentWaitlistRequest } = useRequestSeq();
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
  const paginationFocusRef = React.useRef(null);
  const [summarySnapshot, setSummarySnapshot] = React.useState({
    page: 0,
    rowsPerPage: WAITLIST_PAGE_SIZE,
    totalRows: 0,
  });
  const { rowsPerPage, effectivePage: currentPage, handlePageChange, handleRowsPerPageChange } = useGridPagination({
    page: values.page,
    setValues,
    defaultRowsPerPage: WAITLIST_PAGE_SIZE,
  });

  const waitlistType = values.type === 'guardians' ? 'guardians' : 'veterans';
  const offset = currentPage * rowsPerPage;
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

  const handleClearFilters = React.useCallback(() => {
    setValues({ q: '', vet_type: '', group: '', status: '', page: 0 });
    searchInputRef.current?.focus();
  }, [setValues]);

  const waitlistRequest = React.useMemo(() => {
    const request = {
      type: waitlistType,
      offset,
      limit: rowsPerPage,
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
  }, [waitlistType, offset, rowsPerPage, lastname, vetType, group, status]);

  const loadWaitlist = React.useCallback(async () => {
    const requestSeq = nextWaitlistRequest();
    try {
      setIsLoading(true);

      const response = await api.getWaitlist(waitlistRequest);
      if (!isCurrentWaitlistRequest(requestSeq)) {
        return;
      }

      const pageEntries = Array.isArray(response) ? response : response.rows || [];
      setError(null);
      setEntries(pageEntries);

      const resolvedTotal =
        !Array.isArray(response) && response.total_rows != null
          ? response.total_rows
          : Array.isArray(response)
            ? pageEntries.length >= rowsPerPage
              ? offset + rowsPerPage + 1
              : offset + pageEntries.length
            : Boolean(response.has_more)
              ? offset + rowsPerPage + 1
              : offset + pageEntries.length;

      setSummarySnapshot({ page: currentPage, rowsPerPage, totalRows: resolvedTotal });

      if (!Array.isArray(response) && response.total_rows != null) {
        setTotalRows(response.total_rows);
      } else if (Array.isArray(response)) {
        const hasMoreGuess = pageEntries.length >= rowsPerPage;
        setTotalRows(hasMoreGuess ? offset + rowsPerPage + 1 : offset + pageEntries.length);
      } else {
        const hasMore = Boolean(response.has_more);
        if (hasMore) {
          setTotalRows(offset + rowsPerPage + 1);
        } else {
          setTotalRows(offset + pageEntries.length);
        }
      }
    } catch (err) {
      if (!isCurrentWaitlistRequest(requestSeq)) {
        return;
      }
      setError({
        status: err.status,
        message: "Couldn't load the waitlist.",
      });
      setEntries([]);
      setTotalRows(0);
    } finally {
      if (isCurrentWaitlistRequest(requestSeq)) {
        setIsLoading(false);
      }
    }
  }, [waitlistRequest, offset, rowsPerPage, currentPage, nextWaitlistRequest, isCurrentWaitlistRequest]);

  React.useEffect(() => {
    loadWaitlist();
  }, [loadWaitlist]);

  React.useEffect(() => {
    onReloadReady?.(loadWaitlist);
  }, [loadWaitlist, onReloadReady]);

  const handlePageChangeWithFocus = React.useCallback(
    (event, newPage) => {
      if (event?.currentTarget instanceof HTMLElement) {
        paginationFocusRef.current = event.currentTarget;
      }
      handlePageChange(event, newPage);
    },
    [handlePageChange]
  );

  const handleRowsPerPageChangeWithFocus = React.useCallback(
    (event) => {
      const combobox = waitlistPaginationComboboxFromEvent(event);
      if (combobox) {
        paginationFocusRef.current = combobox;
      }
      handleRowsPerPageChange(event);
      if (combobox) {
        queueMicrotask(() => combobox.focus());
      }
    },
    [handleRowsPerPageChange]
  );

  React.useEffect(() => {
    if (isLoading) {
      return;
    }
    const control = paginationFocusRef.current;
    if (!control) {
      return;
    }
    paginationFocusRef.current = null;
    queueMicrotask(() => restoreWaitlistPaginationFocus(control));
  }, [isLoading]);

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
  const { from, to } = displayedRange(currentPage, rowsPerPage, totalRows);
  const countLabel = totalRows === 0 ? `Showing 0 of 0 ${noun}` : `Showing ${from}–${to} of ${totalRows} ${noun}`;
  const snapRange = displayedRange(summarySnapshot.page, summarySnapshot.rowsPerPage, summarySnapshot.totalRows);
  const snapshotCountLabel =
    summarySnapshot.totalRows === 0
      ? `Showing 0 of 0 ${noun}`
      : `Showing ${snapRange.from}–${snapRange.to} of ${summarySnapshot.totalRows} ${noun}`;
  const showInitialLoadingMessage = isLoading && entries.length === 0;
  const resultCountLabel = showInitialLoadingMessage
    ? null
    : isLoading
      ? snapshotCountLabel
      : countLabel;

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

  const showPagination = !error && (isLoading || totalRows > 0 || currentPage > 0);
  const showInitialSkeleton = isLoading && entries.length === 0;
  const listAriaBusy = isLoading ? 'true' : undefined;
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
    onPageChange: handlePageChangeWithFocus,
    onRowsPerPageChange: handleRowsPerPageChangeWithFocus,
    page: currentPage,
    rowsPerPage,
    labelDisplayedRows: ({ from: pageFrom, to: pageTo, count }) =>
      `${pageFrom}\u2013${pageTo} of ${count}`,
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
          <GridToolbar label="Waitlist" sx={{ flexWrap: 'wrap', width: '100%' }}>
            <Box sx={{ flex: { xs: '0 0 auto', md: '1 1 200px' }, minWidth: 0 }}>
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
          {!error ? (
            <ListSummaryPager
              summary={
                showInitialLoadingMessage ? (
                  <Typography
                    variant="body2"
                    sx={(theme) => ({
                      color: 'text.primary',
                      px: { xs: theme.spacing(1.5), md: theme.spacing(2) },
                      py: theme.spacing(0.5),
                    })}
                  >
                    Loading waitlist…
                  </Typography>
                ) : (
                  <GridResultStrip
                    countLabel={resultCountLabel}
                    chips={isLoading ? [] : chips}
                    showClear={!isLoading && hasActiveFilters}
                    onClear={handleClearFilters}
                    searchInputRef={searchInputRef}
                    clearLabel="Clear filters"
                    sx={(theme) => ({
                      px: { xs: theme.spacing(1.5), md: theme.spacing(2) },
                      py: theme.spacing(0.5),
                    })}
                  />
                )
              }
              pagination={showPagination ? <GridPagination {...tablePaginationProps} /> : null}
            />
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

        {error ? null : showInitialSkeleton ? (
          <Box component="section" aria-label={`${noun} waitlist`} aria-busy="true">
            <GridSkeleton label="Loading waitlist" />
          </Box>
        ) : showFilterEmpty ? (
          <GridEmptyState message={filterEmptyMessage} actionLabel="Clear filters" onAction={handleClearFilters} />
        ) : showGenericEmpty ? (
          <GridEmptyState message={`No ${noun} on waitlist.`} />
        ) : isCompact ? (
          <Box aria-busy={listAriaBusy}>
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
          </Box>
        ) : (
          <Box aria-busy={listAriaBusy} sx={{ width: '100%' }}>
            <DataTable
              columns={waitlistTableColumns(waitlistType)}
              hover
              rows={tableRows}
              stickyTop
              sx={{ width: '100%', tableLayout: 'fixed' }}
            />
          </Box>
        )}

        {showPagination ? <GridPagination {...tablePaginationProps} /> : null}
      </Stack>
    </GridShell>
  );
}
