'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { ArrowClockwise as ArrowClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowClockwise';

import { config } from '@/config';
import { GridChrome } from '@/components/core/grid/grid-chrome';
import { GridEmptyState } from '@/components/core/grid/grid-empty-state';
import { GridFilterSelect } from '@/components/core/grid/grid-filter-select';
import { GridResultStrip } from '@/components/core/grid/grid-result-strip';
import { GridSearchField } from '@/components/core/grid/grid-search-field';
import { GridSegmentedToggle } from '@/components/core/grid/grid-segmented-toggle';
import { GridShell } from '@/components/core/grid/grid-shell';
import { GridSkeleton } from '@/components/core/grid/grid-skeleton';
import { GridToolbar } from '@/components/core/grid/grid-toolbar';
import { focusOnDesktop } from '@/lib/focus-on-desktop';
import { getFlightsSorted, refreshFlights } from '@/lib/flights';
import { FlightCard } from '@/components/main/flight/flight-card';
import { FlightPastRow } from '@/components/main/flight/flight-past-row';
import { FLIGHTS_GRID_CONTROLS } from '@/components/main/flight/flights-list-controls';
import { FLIGHTS_DARK_ACCENT } from '@/components/main/flight/flights-list-inline-filter';
import {
  FLIGHT_LIST_SCOPES,
  FLIGHT_SCOPE_STATUS,
  FLIGHT_STATUS_SCOPE,
  collectFlightYears,
  countFlightsByScope,
  filterFlights,
  partitionFlightsForDisplay,
} from '@/components/main/flight/flights-list-helpers';
import { useGridControls } from '@/hooks/use-grid-controls';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

const STATUS_LABELS = Object.fromEntries(STATUS_OPTIONS.map((option) => [option.value, option.label]));

export function FlightsListView() {
  const searchInputRef = React.useRef(null);
  const { values, setValues } = useGridControls({
    schema: FLIGHTS_GRID_CONTROLS,
    pathname: '/search-flights',
  });

  const [flights, setFlights] = React.useState([]);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [cacheReady, setCacheReady] = React.useState(false);

  const search = values.search || '';
  const yearFilter = values.year || 'all';
  const statusFilter = values.status || FLIGHT_SCOPE_STATUS[FLIGHT_LIST_SCOPES.ACTIVE];
  const scope = values.scope || FLIGHT_LIST_SCOPES.ACTIVE;

  React.useEffect(() => {
    document.title = `Flights | ${config.site.name}`;
    focusOnDesktop(searchInputRef);
  }, []);

  React.useEffect(() => {
    const syncFromCache = () => {
      const cachedFlights = getFlightsSorted();
      if (cachedFlights.length > 0) {
        setFlights(cachedFlights);
        setCacheReady(true);
      }
    };

    syncFromCache();
    const timer = setInterval(syncFromCache, 200);
    const timeout = setTimeout(() => {
      clearInterval(timer);
      setCacheReady(true);
    }, 5000);

    return () => {
      clearInterval(timer);
      clearTimeout(timeout);
    };
  }, []);

  const scopeCounts = React.useMemo(() => countFlightsByScope(flights), [flights]);
  const yearOptions = React.useMemo(() => {
    const years = collectFlightYears(flights);
    return [{ value: 'all', label: 'All years' }, ...years.map((year) => ({ value: year, label: year }))];
  }, [flights]);

  const filteredFlights = React.useMemo(
    () => filterFlights(flights, { search, status: statusFilter, year: yearFilter }),
    [flights, search, statusFilter, yearFilter]
  );

  const scopeFlightPool = React.useMemo(
    () =>
      filterFlights(flights, {
        search: '',
        status: FLIGHT_SCOPE_STATUS[scope] ?? 'all',
        year: yearFilter,
      }),
    [flights, scope, yearFilter]
  );

  const display = React.useMemo(
    () => partitionFlightsForDisplay(filteredFlights, { scope }),
    [filteredFlights, scope]
  );

  const hasActiveFilters =
    Boolean(search) ||
    yearFilter !== 'all' ||
    scope !== FLIGHT_LIST_SCOPES.ACTIVE ||
    statusFilter !== FLIGHT_SCOPE_STATUS[FLIGHT_LIST_SCOPES.ACTIVE];

  const handleScopeChange = (_event, newScope) => {
    if (!newScope) {
      return;
    }
    setValues({
      scope: newScope,
      status: FLIGHT_SCOPE_STATUS[newScope] ?? 'all',
    });
  };

  const handleStatusFilterChange = (value) => {
    const nextScope = FLIGHT_STATUS_SCOPE[value] ?? scope;
    setValues({
      status: value,
      scope: nextScope,
    });
  };

  const handleClearFilters = () => {
    setValues({
      search: '',
      year: 'all',
      status: FLIGHT_SCOPE_STATUS[FLIGHT_LIST_SCOPES.ALL],
      scope: FLIGHT_LIST_SCOPES.ALL,
    });
    searchInputRef.current?.focus();
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const updatedFlights = await refreshFlights();
      const sorted = [...updatedFlights].sort((a, b) => new Date(b.flight_date) - new Date(a.flight_date));
      setFlights(sorted);
      setCacheReady(true);
    } finally {
      setIsRefreshing(false);
    }
  };

  const isBootstrapping = !cacheReady && flights.length === 0;
  const showEmptyLoaded = cacheReady && flights.length === 0;
  const showEmptyFiltered = !showEmptyLoaded && !isBootstrapping && filteredFlights.length === 0;

  const countLabel = `Showing ${filteredFlights.length} of ${scopeFlightPool.length} flight${
    scopeFlightPool.length !== 1 ? 's' : ''
  }`;

  return (
    <Stack spacing={2} sx={{ minWidth: 0 }}>
      <GridShell>
        <Stack spacing={0} sx={{ minWidth: 0 }}>
          <GridChrome variant="outlinedCard">
            <GridToolbar
              label="Flights toolbar"
              sx={{ px: 0, py: 0, alignItems: { md: 'center' }, flexWrap: { md: 'nowrap' } }}
            >
              <GridSegmentedToggle
                label="Flight list scope"
                value={scope}
                onChange={handleScopeChange}
                fullWidth={false}
                options={[
                  {
                    value: FLIGHT_LIST_SCOPES.ACTIVE,
                    label: `Active (${scopeCounts.active})`,
                  },
                  {
                    value: FLIGHT_LIST_SCOPES.PAST,
                    label: `Past (${scopeCounts.past})`,
                  },
                  {
                    value: FLIGHT_LIST_SCOPES.ALL,
                    label: `All (${scopeCounts.all})`,
                  },
                ]}
              />
              <Box
                sx={{
                  flex: { xs: '0 0 auto', md: '1 1 220px' },
                  width: { xs: '100%', md: 'auto' },
                  minWidth: { md: 240 },
                }}
              >
                <GridSearchField
                  inputRef={searchInputRef}
                  label="Search flights by name or number"
                  placeholder="Search flights..."
                  value={search}
                  onChange={(value) => setValues({ search: value })}
                />
              </Box>
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
                <GridFilterSelect
                  label="Year"
                  value={yearFilter}
                  options={yearOptions}
                  onChange={(value) => setValues({ year: value })}
                  minWidth={140}
                  displayValue={(selected) =>
                    yearOptions.find((option) => option.value === selected)?.label || 'All years'
                  }
                />
                <GridFilterSelect
                  label="Status"
                  value={statusFilter}
                  options={STATUS_OPTIONS}
                  onChange={handleStatusFilterChange}
                  minWidth={150}
                  displayValue={(selected) => STATUS_LABELS[selected] || 'All'}
                />
                <Tooltip title={isRefreshing ? 'Refreshing flights' : 'Refresh'}>
                  <span>
                    <IconButton
                      aria-label="Refresh"
                      disabled={isRefreshing}
                      onClick={handleRefresh}
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        minWidth: { xs: 44, md: 40 },
                        minHeight: { xs: 44, md: 40 },
                        color: (theme) => (theme.palette.mode === 'dark' ? FLIGHTS_DARK_ACCENT : 'primary.main'),
                      }}
                    >
                      {isRefreshing ? <CircularProgress color="inherit" size={20} /> : <ArrowClockwiseIcon size={20} />}
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            </GridToolbar>

            {!isBootstrapping && flights.length > 0 ? (
              <GridResultStrip
                countLabel={countLabel}
                showClear={hasActiveFilters}
                onClear={handleClearFilters}
                searchInputRef={searchInputRef}
                clearLabel="Clear filters"
                sx={{ px: 0, py: 0 }}
              />
            ) : null}
          </GridChrome>

          {isBootstrapping ? (
            <GridSkeleton label="Loading flights" />
          ) : showEmptyLoaded ? (
            <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
              No flights found. Flights will appear here once they are loaded.
            </Box>
          ) : showEmptyFiltered ? (
            <GridEmptyState
              message="No flights match your search criteria. Try adjusting your filters."
              actionLabel="Clear filters"
              onAction={handleClearFilters}
            />
          ) : (
            <Stack spacing={3} sx={{ minWidth: 0, pt: 0 }}>
              {display.showActiveSection ? (
                <Stack spacing={1.5}>
                  <Typography variant="overline" color="text.secondary">
                    Active &amp; upcoming · {display.activeFlights.length} flight
                    {display.activeFlights.length !== 1 ? 's' : ''}
                  </Typography>
                  <Box
                    style={{ minWidth: '0px', overflowX: 'hidden' }}
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: {
                        xs: '1fr',
                        sm: 'repeat(2, 1fr)',
                        md: 'repeat(3, minmax(0, 1fr))',
                        lg: 'repeat(3, minmax(0, 1fr))',
                        xl: 'repeat(auto-fill, minmax(280px, 1fr))',
                      },
                      gap: 3,
                    }}
                  >
                    {display.activeFlights.map((flight) => (
                      <FlightCard key={flight._id} flight={flight} />
                    ))}
                  </Box>
                </Stack>
              ) : null}

              {(scope === FLIGHT_LIST_SCOPES.PAST || scope === FLIGHT_LIST_SCOPES.ALL) &&
              display.pastFlights.length > 0 ? (
                <Stack spacing={1.5}>
                  <Typography variant="overline" color="text.secondary">
                    {scope === FLIGHT_LIST_SCOPES.ALL ? 'Past · completed' : 'Past flights'} ·{' '}
                    {display.pastFlights.length} flight{display.pastFlights.length !== 1 ? 's' : ''}
                  </Typography>
                  <Stack spacing={1}>
                    {display.pastFlights.map((flight) => (
                      <FlightPastRow key={flight._id} flight={flight} />
                    ))}
                  </Stack>
                </Stack>
              ) : null}

              {!display.showActiveSection && display.pastFlights.length === 0 && display.activeFlights.length === 0 ? (
                <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>No flights in this view.</Box>
              ) : null}
            </Stack>
          )}
        </Stack>
      </GridShell>
    </Stack>
  );
}