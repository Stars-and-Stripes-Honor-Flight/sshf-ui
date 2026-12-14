'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CheckCircle as CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle as CircleIcon } from '@phosphor-icons/react/dist/ssr/Circle';

import { config } from '@/config';
import { paths } from '@/paths';
import { DataTable } from '@/components/core/data-table';
import { ErrorState } from '@/components/core/error-state';
import { GRID_DARK_ACCENT } from '@/components/core/grid/grid-accent';
import { GridCardList } from '@/components/core/grid/grid-card-list';
import { GridChrome } from '@/components/core/grid/grid-chrome';
import { GridEmptyState } from '@/components/core/grid/grid-empty-state';
import { GridFiltersButton } from '@/components/core/grid/grid-filters-button';
import { GridFilterSelect } from '@/components/core/grid/grid-filter-select';
import { GridFiltersSheet } from '@/components/core/grid/grid-filters-sheet';
import { GridResultStrip } from '@/components/core/grid/grid-result-strip';
import { GridSearchField } from '@/components/core/grid/grid-search-field';
import { GridShell } from '@/components/core/grid/grid-shell';
import { GridSkeleton } from '@/components/core/grid/grid-skeleton';
import { GridToolbar } from '@/components/core/grid/grid-toolbar';
import { GRID_TOOLBAR_CONTROL_SX } from '@/components/core/grid/grid-touch-targets';
import { useGridCompact } from '@/components/core/grid/use-grid-compact';
import { SearchResultCard, SearchSimilarDivider } from '@/components/main/search/search-card-view';
import { rememberGuardianPairing, searchColumns } from '@/components/main/search/search-columns';
import { useGridControls } from '@/hooks/use-grid-controls';
import { api } from '@/lib/api';
import { focusOnDesktop } from '@/lib/focus-on-desktop';
import { ensureFlightPrefix, formatFlightNameForDisplay, getFlights } from '@/lib/flights';
import { isValidPhoneSearchTerm } from '@/lib/phone-search';
import { classifySearchResults } from '@/lib/search-match';

const RESULT_CAP = 25;

const STATUS_OPTIONS = [
  'All',
  'Active',
  'Flown',
  'Deceased',
  'Removed',
  'Future-Spring',
  'Future-Fall',
  'Future-PostRestriction',
  'Copied',
];

const SEARCH_CONTROLS = {
  lastName: { defaultValue: '' },
  status: {
    defaultValue: 'Active',
    parse: (raw) => (raw == null || raw === '' ? 'Active' : raw),
    serialize: (value) => (value == null || value === '' || value === 'Active' ? '' : String(value)),
  },
  flight: {
    defaultValue: 'All',
    parse: (raw) => {
      if (raw == null || raw === '' || raw === 'All') {
        return 'All';
      }
      return formatFlightNameForDisplay(raw);
    },
    serialize: (value) => (value == null || value === '' || value === 'All' ? '' : String(value)),
  },
  phoneNum: { defaultValue: '' },
};

export function SearchPageView() {
  const router = useRouter();
  const isCompact = useGridCompact();
  const searchInputRef = React.useRef(null);
  const { values, setValues, clear } = useGridControls({
    schema: SEARCH_CONTROLS,
    pathname: '/search',
  });

  const [flights, setFlights] = React.useState([]);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [rows, setRows] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(null);
  const [exactOnly, setExactOnly] = React.useState(false);
  const [reloadKey, setReloadKey] = React.useState(0);

  const status = values.status || 'Active';
  const flight = values.flight || 'All';
  const lastName = values.lastName || '';
  const phoneNum = values.phoneNum || '';

  const [quickSearch, setQuickSearch] = React.useState('');
  const phoneSearch = isValidPhoneSearchTerm(phoneNum) ? phoneNum : '';
  const searchMatchQuery = phoneSearch || lastName;
  const searchMatchType = phoneSearch ? 'phone' : 'name';

  const handleSearchChange = React.useCallback(
    (value) => {
      const next = value ?? '';
      setQuickSearch(next);
      if (isValidPhoneSearchTerm(next)) {
        setValues({ phoneNum: next, lastName: '' });
        return;
      }
      setValues({ lastName: next, phoneNum: '' });
    },
    [setValues]
  );

  const handleStatusChange = (next) => {
    setValues({ status: next });
  };

  const handleFlightChange = (next) => {
    if (next === 'All') {
      setValues({ flight: 'All' });
      return;
    }
    if (status !== 'All') {
      setValues({ flight: next, status: 'All' });
      return;
    }
    setValues({ flight: next });
  };

  const clearAll = React.useCallback(() => {
    setQuickSearch('');
    clear();
    setExactOnly(false);
    searchInputRef.current?.focus();
  }, [clear]);

  React.useEffect(() => {
    document.title = `Veterans & Guardians | ${config.site.name}`;
    setQuickSearch(values.lastName || '');
    focusOnDesktop(searchInputRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed the field once from the URL
  }, []);

  React.useEffect(() => {
    const checkFlights = () => {
      const cachedFlights = getFlights();
      if (cachedFlights.length > 0) {
        setFlights(cachedFlights);
      }
    };
    checkFlights();
    const timer = setInterval(checkFlights, 200);
    const timeout = setTimeout(() => clearInterval(timer), 5000);
    return () => {
      clearInterval(timer);
      clearTimeout(timeout);
    };
  }, []);

  React.useEffect(() => {
    setExactOnly(false);
  }, [searchMatchQuery, searchMatchType]);

  React.useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      try {
        const response = await api.search({
          limit: RESULT_CAP,
          lastname: phoneSearch ? '' : lastName,
          phone_num: phoneSearch,
          status,
          flight: flight !== 'All' ? ensureFlightPrefix(flight) : 'All',
        });
        if (cancelled) {
          return;
        }
        const results = Array.isArray(response?.rows)
          ? response.rows.map((row) => ({
              ...row.value,
              id: row.id || row.value?.id,
            }))
          : [];
        setRows(results);
        setLoadError(null);
      } catch (error) {
        if (cancelled) {
          return;
        }
        setRows([]);
        setLoadError({
          status: error?.status,
          message: "Couldn't load these results.",
        });
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [flight, lastName, phoneSearch, reloadKey, status]);

  const { exactMatches, similarMatches } = React.useMemo(() => {
    if (!searchMatchQuery) {
      return { exactMatches: rows, similarMatches: [] };
    }
    return classifySearchResults(rows, searchMatchQuery, searchMatchType);
  }, [rows, searchMatchQuery, searchMatchType]);

  const hasSimilarResults = Boolean(searchMatchQuery) && similarMatches.length > 0;
  const visibleCount = searchMatchQuery && exactOnly ? exactMatches.length : rows.length;

  const displayedRows = React.useMemo(() => {
    if (!searchMatchQuery) {
      return rows;
    }

    const exactRows = exactMatches.map((row) => ({
      ...row,
      searchMatch: 'exact',
      searchQuery: searchMatchQuery,
      searchType: searchMatchType,
    }));
    const visibleSimilarRows = exactOnly ? [] : similarMatches;
    const similarRows = visibleSimilarRows.map((row) => ({
      ...row,
      searchMatch: 'similar',
      searchQuery: searchMatchQuery,
      searchType: searchMatchType,
    }));
    const divider =
      exactRows.length > 0 && similarRows.length > 0
        ? [
            {
              id: '__similar-results-divider__',
              searchSectionDivider: true,
              similarCount: similarRows.length,
            },
          ]
        : [];

    return [...exactRows, ...divider, ...similarRows];
  }, [exactMatches, exactOnly, rows, searchMatchQuery, searchMatchType, similarMatches]);

  const flightOptions = React.useMemo(() => {
    const options = [
      { value: 'All', label: 'All flights' },
      ...flights.map((flightOption) => {
        const displayName = formatFlightNameForDisplay(flightOption.name);
        return { value: displayName, label: displayName };
      }),
    ];
    if (flight !== 'All' && !options.some((option) => option.value === flight)) {
      options.push({ value: flight, label: flight });
    }
    return options;
  }, [flight, flights]);

  const statusOptions = STATUS_OPTIONS.map((value) => ({ value, label: value }));

  const statusChipLabel =
    status === 'Active'
      ? null
      : status === 'All' && flight !== 'All'
        ? 'Status: All (auto-updated for flight)'
        : `Status: ${status}`;

  const filterCount = [status !== 'Active', flight !== 'All', Boolean(phoneSearch)].filter(Boolean).length;
  const hasActiveFilters =
    status !== 'Active' || flight !== 'All' || Boolean(lastName) || Boolean(phoneSearch);
  const emptyFiltered =
    (status !== 'Active' && status !== 'All') ||
    flight !== 'All' ||
    Boolean(lastName) ||
    Boolean(phoneSearch);
  const countLabel = `${visibleCount} results`;
  const emptyMessage = emptyFiltered ? 'No results match these filters.' : 'No results found.';

  const chips = [];
  if (statusChipLabel) {
    chips.push({
      id: 'status',
      label: statusChipLabel,
      onRemove: () => handleStatusChange('Active'),
    });
  }
  if (flight !== 'All') {
    chips.push({
      id: 'flight',
      label: `Flight: ${formatFlightNameForDisplay(flight)}`,
      onRemove: () => handleFlightChange('All'),
    });
  }

  const handleRowNavigate = React.useCallback(
    (row) => {
      if (row?.searchSectionDivider) {
        return;
      }
      rememberGuardianPairing(row);
      if (row?.type === 'Veteran') {
        router.push(paths.main.veterans.details(row.id));
      } else if (row?.type === 'Guardian') {
        router.push(paths.main.guardians.details(row.id));
      }
    },
    [router]
  );

  const filters = (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      spacing={1.5}
      sx={{ width: { xs: '100%', md: 'auto' }, flex: '0 0 auto' }}
    >
      <GridFilterSelect
        label="Status"
        value={status}
        options={statusOptions}
        onChange={handleStatusChange}
        minWidth={236}
      />
      <GridFilterSelect
        label="Flight"
        value={flight}
        options={flightOptions}
        onChange={handleFlightChange}
        disabled={flights.length === 0}
        minWidth={188}
        displayValue={(selected) => (selected === 'All' ? 'All flights' : selected)}
      />
    </Stack>
  );

  const showError = !isLoading && Boolean(loadError);
  const showEmpty = !isLoading && !loadError && rows.length === 0;
  const showResults = !isLoading && !loadError && displayedRows.length > 0;
  const canRetry = loadError?.status !== 403 && loadError?.status !== 404;

  const resultNodes = displayedRows.map((row) => {
    if (row.searchSectionDivider) {
      return <SearchSimilarDivider key={row.id} count={row.similarCount} />;
    }
    return <SearchResultCard key={row.id} row={row} />;
  });

  return (
    <GridShell>
      <Stack spacing={0}>
        <GridChrome>
          <GridToolbar
            label="Search Veterans & Guardians"
            sx={{ flexWrap: 'nowrap', width: '100%' }}
          >
            <Box sx={{ flex: '1 1 auto', minWidth: 0, width: '100%' }}>
              <GridSearchField
                label="Search by last name or phone"
                placeholder="Search by last name or phone"
                value={quickSearch}
                onChange={handleSearchChange}
                inputRef={searchInputRef}
                debounceMs={0}
              />
            </Box>
            {isCompact ? (
              <Box sx={{ flex: '0 0 auto', flexShrink: 0 }}>
                <GridFiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
              </Box>
            ) : (
              filters
            )}
          </GridToolbar>
          {!showError ? (
            <GridResultStrip
              countLabel={countLabel}
              chips={chips}
              showClear={hasActiveFilters}
              onClear={clearAll}
              searchInputRef={searchInputRef}
              clearLabel="Clear all"
            />
          ) : null}
          {hasSimilarResults && !isLoading && !showError ? (
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1}
              sx={{
                px: { xs: 1.5, md: 2 },
                pb: 1,
                alignItems: { md: 'center' },
                justifyContent: 'space-between',
              }}
            >
              <Typography variant="body2" color="text.secondary">
                {exactMatches.length} exact · {similarMatches.length} similar matches
              </Typography>
              <Button
                type="button"
                aria-pressed={exactOnly}
                onClick={() => setExactOnly((current) => !current)}
                startIcon={exactOnly ? <CheckCircleIcon size={16} weight="fill" aria-hidden /> : <CircleIcon size={16} aria-hidden />}
                variant={exactOnly ? 'contained' : 'outlined'}
                sx={(theme) => ({
                  ...GRID_TOOLBAR_CONTROL_SX(theme),
                  flexShrink: 0,
                  alignSelf: 'flex-start',
                  fontWeight: exactOnly ? theme.controls?.fontWeightSelected ?? 600 : theme.controls?.fontWeight ?? 500,
                  ...(exactOnly
                    ? {}
                    : {
                        color: theme.palette.primary.main,
                        borderColor: theme.palette.primary.main,
                        ...theme.applyStyles('dark', {
                          color: GRID_DARK_ACCENT,
                          borderColor: GRID_DARK_ACCENT,
                        }),
                      }),
                })}
              >
                Exact only
              </Button>
            </Stack>
          ) : null}
          {hasSimilarResults && exactMatches.length === 0 && !isLoading && !showError ? (
            <Box
              role="status"
              sx={(theme) => ({
                mx: { xs: 1.5, md: 2 },
                mb: 1,
                px: 1.5,
                py: 1,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: theme.palette.mode === 'dark' ? 'background.level1' : 'action.hover',
              })}
            >
              <Typography variant="body2" color="text.secondary">
                {exactOnly ? (
                  <>
                    No exact matches for &apos;{searchMatchQuery}&apos; — Exact only is on. Turn it off to see{' '}
                    {similarMatches.length} {similarMatches.length === 1 ? 'similar match' : 'similar matches'}.
                  </>
                ) : (
                  <>
                    No exact matches for &apos;{searchMatchQuery}&apos; — showing {similarMatches.length} similar matches
                  </>
                )}
              </Typography>
            </Box>
          ) : null}
        </GridChrome>

        {isCompact ? (
          <GridFiltersSheet
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            onApply={() => setFiltersOpen(false)}
            title="Filters"
          >
            {filters}
          </GridFiltersSheet>
        ) : null}

        {isLoading ? <GridSkeleton label="Loading search results" /> : null}

        {showError ? (
          <Box sx={{ p: 2 }}>
            <ErrorState
              message="Couldn't load these results."
              actionLabel="Try again"
              onAction={canRetry ? () => setReloadKey((key) => key + 1) : undefined}
              actionDisabled={isLoading}
            />
          </Box>
        ) : null}

        {showEmpty ? (
          <GridEmptyState
            message={emptyMessage}
            actionLabel={emptyFiltered ? 'Clear filters' : undefined}
            onAction={emptyFiltered ? clearAll : undefined}
          />
        ) : null}

        {showResults && isCompact ? <GridCardList label="Search results">{resultNodes}</GridCardList> : null}

        {showResults && !isCompact ? (
          <DataTable
            columns={searchColumns}
            hover
            rows={displayedRows}
            stickyTop
            sx={{ width: '100%', tableLayout: 'fixed' }}
            onClick={(event, row) => handleRowNavigate(row)}
            renderRowDivider={(row) =>
              row.searchSectionDivider ? <SearchSimilarDivider count={row.similarCount} /> : null
            }
          />
        ) : null}
      </Stack>
    </GridShell>
  );
}
