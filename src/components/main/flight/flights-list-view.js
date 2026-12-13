'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { ArrowClockwise as ArrowClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowClockwise';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { config } from '@/config';
import { focusOnDesktop } from '@/lib/focus-on-desktop';
import { getFlightsSorted, refreshFlights } from '@/lib/flights';
import { FlightCard } from '@/components/main/flight/flight-card';
import { FlightPastRow } from '@/components/main/flight/flight-past-row';
import {
  FLIGHTS_DARK_ACCENT,
  FlightsListInlineFilter,
  flightsToolbarControlSx,
} from '@/components/main/flight/flights-list-inline-filter';
import {
  FLIGHT_LIST_DEFAULT_SCOPE,
  FLIGHT_LIST_SCOPES,
  FLIGHT_SCOPE_STATUS,
  FLIGHT_STATUS_SCOPE,
  collectFlightYears,
  countFlightsByScope,
  filterFlights,
  partitionFlightsForDisplay,
} from '@/components/main/flight/flights-list-helpers';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

const scopeToggleGroupSx = {
  flexShrink: 0,
  width: { xs: '100%', md: 'auto' },
  '& .MuiToggleButtonGroup-grouped': {
    flex: { xs: 1, md: '0 0 auto' },
  },
  '& .MuiToggleButton-root': {
    textTransform: 'none',
    whiteSpace: 'nowrap',
    py: 0.75,
    px: 1.5,
    minHeight: { xs: 44, md: 40 },
    fontSize: '0.875rem',
    fontWeight: 600,
    lineHeight: 1.25,
    color: 'text.primary',
    borderColor: 'divider',
  },
  '& .MuiToggleButton-root.Mui-selected': {
    bgcolor: 'primary.main',
    color: 'primary.contrastText',
    '&:hover': {
      bgcolor: 'primary.dark',
    },
  },
};

const flightsTextButtonSx = {
  ...flightsToolbarControlSx,
  minWidth: { xs: 44, md: 'auto' },
};

function parseScope(value) {
  if (value === FLIGHT_LIST_SCOPES.PAST || value === FLIGHT_LIST_SCOPES.ALL) {
    return value;
  }
  return FLIGHT_LIST_DEFAULT_SCOPE;
}

export function FlightsListView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [flights, setFlights] = React.useState([]);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [yearFilter, setYearFilter] = React.useState('all');
  const [scope, setScope] = React.useState(FLIGHT_LIST_DEFAULT_SCOPE);
  const [isInitialized, setIsInitialized] = React.useState(false);
  const searchInputRef = React.useRef(null);

  React.useEffect(() => {
    document.title = `Flights | ${config.site.name}`;

    const urlSearch = searchParams.get('search') || '';
    const urlYear = searchParams.get('year') || 'all';
    const urlScopeParam = searchParams.get('scope');
    const urlStatusParam = searchParams.get('status');
    const urlScope = parseScope(urlScopeParam);
    let initialScope = urlScope;
    let initialStatus = FLIGHT_SCOPE_STATUS[urlScope];

    if (!urlScopeParam && urlStatusParam && FLIGHT_STATUS_SCOPE[urlStatusParam]) {
      initialScope = FLIGHT_STATUS_SCOPE[urlStatusParam];
      initialStatus = urlStatusParam;
    } else if (urlScopeParam && urlStatusParam && urlStatusParam !== FLIGHT_SCOPE_STATUS[urlScope]) {
      initialStatus = FLIGHT_SCOPE_STATUS[urlScope];
    }

    setSearchQuery(urlSearch);
    setDebouncedSearch(urlSearch);
    setStatusFilter(initialStatus);
    setYearFilter(urlYear);
    setScope(initialScope);
    setIsInitialized(true);

    setFlights(getFlightsSorted());
    focusOnDesktop(searchInputRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const syncUrlParams = React.useCallback(
    (mutator) => {
      if (!isInitialized) {
        return;
      }
      const params = new URLSearchParams(window.location.search);
      mutator(params);
      const newUrl = params.toString() ? `?${params.toString()}` : '/search-flights';
      router.replace(newUrl, { scroll: false });
    },
    [isInitialized, router]
  );

  React.useEffect(() => {
    syncUrlParams((params) => {
      if (debouncedSearch) {
        params.set('search', debouncedSearch);
      } else {
        params.delete('search');
      }
    });
  }, [debouncedSearch, syncUrlParams]);

  React.useEffect(() => {
    syncUrlParams((params) => {
      if (statusFilter !== 'all') {
        params.set('status', statusFilter);
      } else {
        params.delete('status');
      }
    });
  }, [statusFilter, syncUrlParams]);

  React.useEffect(() => {
    syncUrlParams((params) => {
      if (yearFilter !== 'all') {
        params.set('year', yearFilter);
      } else {
        params.delete('year');
      }
    });
  }, [yearFilter, syncUrlParams]);

  React.useEffect(() => {
    syncUrlParams((params) => {
      if (scope !== FLIGHT_LIST_DEFAULT_SCOPE) {
        params.set('scope', scope);
      } else {
        params.delete('scope');
      }
    });
  }, [scope, syncUrlParams]);

  React.useEffect(() => {
    const checkFlights = () => {
      const cachedFlights = getFlightsSorted();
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

  const scopeCounts = React.useMemo(() => countFlightsByScope(flights), [flights]);
  const yearOptions = React.useMemo(() => {
    const years = collectFlightYears(flights);
    return [{ value: 'all', label: 'All years' }, ...years.map((year) => ({ value: year, label: year }))];
  }, [flights]);

  const filteredFlights = React.useMemo(
    () => filterFlights(flights, { search: debouncedSearch, status: statusFilter, year: yearFilter }),
    [flights, debouncedSearch, statusFilter, yearFilter]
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

  const statusDisplayValue = STATUS_OPTIONS.find((option) => option.value === statusFilter)?.label || 'All';
  const yearDisplayValue = yearOptions.find((option) => option.value === yearFilter)?.label || 'All years';
  const hasActiveFilters = Boolean(debouncedSearch) || statusFilter !== 'all' || yearFilter !== 'all';

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setYearFilter('all');
    setScope(FLIGHT_LIST_SCOPES.ALL);
    setStatusFilter(FLIGHT_SCOPE_STATUS[FLIGHT_LIST_SCOPES.ALL]);
  };

  const handleScopeChange = (_event, newScope) => {
    if (newScope) {
      setScope(newScope);
      setStatusFilter(FLIGHT_SCOPE_STATUS[newScope] ?? 'all');
    }
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
    const nextScope = FLIGHT_STATUS_SCOPE[value];
    if (nextScope) {
      setScope(nextScope);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const updatedFlights = await refreshFlights();
      const sorted = [...updatedFlights].sort((a, b) => new Date(b.flight_date) - new Date(a.flight_date));
      setFlights(sorted);
    } finally {
      setIsRefreshing(false);
    }
  };

  const showEmptyLoaded = flights.length === 0;
  const showEmptyFiltered = !showEmptyLoaded && filteredFlights.length === 0;

  return (
    <Stack spacing={2} sx={{ minWidth: 0 }}>
      <Card variant="outlined" sx={{ overflow: 'hidden' }}>
        <Stack spacing={2} sx={{ p: 2 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { xs: 'stretch', md: 'center' }, flexWrap: 'wrap' }}
          >
            <ToggleButtonGroup exclusive onChange={handleScopeChange} size="small" sx={scopeToggleGroupSx} value={scope}>
              <ToggleButton value={FLIGHT_LIST_SCOPES.ACTIVE} aria-label={`Active flights (${scopeCounts.active})`}>
                Active ({scopeCounts.active})
              </ToggleButton>
              <ToggleButton value={FLIGHT_LIST_SCOPES.PAST} aria-label={`Past flights (${scopeCounts.past})`}>
                Past ({scopeCounts.past})
              </ToggleButton>
              <ToggleButton value={FLIGHT_LIST_SCOPES.ALL} aria-label={`All flights (${scopeCounts.all})`}>
                All ({scopeCounts.all})
              </ToggleButton>
            </ToggleButtonGroup>

            <OutlinedInput
              inputRef={searchInputRef}
              inputProps={{ 'aria-label': 'Search flights by name or number' }}
              placeholder="Search flights..."
              value={searchQuery}
              onChange={handleSearchChange}
              fullWidth
              startAdornment={
                <InputAdornment position="start">
                  <MagnifyingGlassIcon size={18} />
                </InputAdornment>
              }
              endAdornment={
                searchQuery ? (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="Clear search"
                      edge="end"
                      onClick={handleClearSearch}
                      size="small"
                      sx={{ minWidth: { xs: 44, md: 36 }, minHeight: { xs: 44, md: 36 } }}
                    >
                      <XIcon />
                    </IconButton>
                  </InputAdornment>
                ) : null
              }
              sx={{
                flex: { xs: '0 0 auto', md: '1 1 220px' },
                width: { xs: '100%', md: 'auto' },
                minWidth: { md: 240 },
                minHeight: { xs: 44, md: 40 },
                '& .MuiOutlinedInput-input': {
                  py: { xs: 1.25, md: 1 },
                },
              }}
            />

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <FlightsListInlineFilter
                displayValue={yearDisplayValue}
                label="Year"
                onChange={setYearFilter}
                options={yearOptions}
                value={yearFilter}
              />
              <FlightsListInlineFilter
                displayValue={statusDisplayValue}
                label="Status"
                onChange={handleStatusFilterChange}
                options={STATUS_OPTIONS}
                value={statusFilter}
              />
              {hasActiveFilters ? (
                <Button color="inherit" onClick={handleClearFilters} sx={flightsTextButtonSx}>
                  Clear filters
                </Button>
              ) : null}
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
                    {isRefreshing ? (
                      <CircularProgress color="inherit" size={20} />
                    ) : (
                      <ArrowClockwiseIcon size={20} />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Stack>

          {flights.length > 0 ? (
            <Typography variant="body2" color="text.secondary">
              Showing {filteredFlights.length} of {scopeFlightPool.length} flight
              {scopeFlightPool.length !== 1 ? 's' : ''}
            </Typography>
          ) : null}
        </Stack>
      </Card>

      {showEmptyLoaded ? (
        <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
          No flights found. Flights will appear here once they are loaded.
        </Box>
      ) : showEmptyFiltered ? (
        <Box sx={{ p: 2, textAlign: 'center' }}>
          <Typography color="text.secondary" sx={{ mb: 1 }}>
            No flights match your search criteria. Try adjusting your filters.
          </Typography>
          <Button color="inherit" onClick={handleClearFilters} sx={flightsTextButtonSx}>
            Clear filters
          </Button>
        </Box>
      ) : (
        <Stack spacing={3} sx={{ minWidth: 0 }}>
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

          {(scope === FLIGHT_LIST_SCOPES.PAST || scope === FLIGHT_LIST_SCOPES.ALL) && display.pastFlights.length > 0 ? (
            <Stack spacing={1.5}>
              <Typography variant="overline" color="text.secondary">
                {scope === FLIGHT_LIST_SCOPES.ALL ? 'Past · completed' : 'Past flights'} · {display.pastFlights.length}{' '}
                flight{display.pastFlights.length !== 1 ? 's' : ''}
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
  );
}