'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useMediaQuery, useTheme } from '@mui/material';
import { ArrowClockwise as ArrowClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowClockwise';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';

import { config } from '@/config';
import { focusOnDesktop } from '@/lib/focus-on-desktop';
import { getFlightsSorted, refreshFlights } from '@/lib/flights';
import { FlightCard } from '@/components/main/flight/flight-card';
import {
  applyFlightFilters,
  getFlightYears,
  getScopeCounts,
  partitionByTimeline,
} from '@/components/main/flight/flights-list-filters';

const GRID_SX = {
  display: 'grid',
  gridTemplateColumns: {
    xs: '1fr',
    sm: 'repeat(2, 1fr)',
    md: 'repeat(3, 1fr)',
    lg: 'repeat(4, 1fr)',
  },
  gap: 3,
  minWidth: 0,
  overflowX: 'hidden',
};

function FlightCardGrid({ flights, focusFlightId, onFocused }) {
  return (
    <Box sx={GRID_SX}>
      {flights.map((flight) => (
        <FlightCard
          key={flight._id}
          flight={flight}
          focusOnMount={focusFlightId === flight._id}
          onFocused={onFocused}
        />
      ))}
    </Box>
  );
}

export function FlightsListView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [flights, setFlights] = React.useState([]);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [scopeFilter, setScopeFilter] = React.useState('upcoming');
  const [yearFilter, setYearFilter] = React.useState('all');
  const [mobilePastExpanded, setMobilePastExpanded] = React.useState(false);
  const [focusFlightId, setFocusFlightId] = React.useState(null);
  const [isInitialized, setIsInitialized] = React.useState(false);
  const searchInputRef = React.useRef(null);
  const firstHiddenPastIdRef = React.useRef(null);

  React.useEffect(() => {
    document.title = `Search Flights | ${config.site.name}`;

    const urlSearch = searchParams.get('search') || '';
    const urlStatus = searchParams.get('status') || 'all';

    setSearchQuery(urlSearch);
    setDebouncedSearch(urlSearch);
    setStatusFilter(urlStatus);
    setIsInitialized(true);

    const cachedFlights = getFlightsSorted();
    setFlights(cachedFlights);

    focusOnDesktop(searchInputRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  React.useEffect(() => {
    if (!isInitialized) return;

    const params = new URLSearchParams(window.location.search);
    if (debouncedSearch) {
      params.set('search', debouncedSearch);
    } else {
      params.delete('search');
    }

    const newUrl = params.toString() ? `?${params.toString()}` : '/search-flights';
    router.replace(newUrl, { scroll: false });
  }, [debouncedSearch, isInitialized, router]);

  React.useEffect(() => {
    if (!isInitialized) return;

    const params = new URLSearchParams(window.location.search);
    if (statusFilter !== 'all') {
      params.set('status', statusFilter);
    } else {
      params.delete('status');
    }

    const newUrl = params.toString() ? `?${params.toString()}` : '/search-flights';
    router.replace(newUrl, { scroll: false });
  }, [statusFilter, isInitialized, router]);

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

  const scopeCounts = React.useMemo(() => getScopeCounts(flights), [flights]);
  const yearOptions = React.useMemo(() => getFlightYears(flights), [flights]);

  const filteredFlights = React.useMemo(
    () =>
      applyFlightFilters(flights, {
        search: debouncedSearch,
        status: statusFilter,
        year: yearFilter,
      }),
    [flights, debouncedSearch, statusFilter, yearFilter],
  );

  const { upcoming: filteredUpcoming, past: filteredPast } = React.useMemo(
    () => partitionByTimeline(filteredFlights),
    [filteredFlights],
  );

  const hasFilterControlsActive =
    Boolean(debouncedSearch) || statusFilter !== 'all' || yearFilter !== 'all';

  const visiblePastFlights = React.useMemo(() => {
    if (!isMobile || scopeFilter !== 'all' || mobilePastExpanded) {
      return filteredPast;
    }
    return filteredPast.slice(0, 1);
  }, [filteredPast, isMobile, mobilePastExpanded, scopeFilter]);

  const hiddenPastCount =
    isMobile && scopeFilter === 'all' && !mobilePastExpanded
      ? Math.max(0, filteredPast.length - 1)
      : 0;

  const showUpcomingSection =
    scopeFilter === 'all' || scopeFilter === 'upcoming';
  const showPastSection = scopeFilter === 'all' || scopeFilter === 'past';

  const displayedUpcoming = showUpcomingSection ? filteredUpcoming : [];
  const displayedPast = showPastSection ? visiblePastFlights : [];

  const hasVisibleFlights = displayedUpcoming.length > 0 || displayedPast.length > 0;

  const catalogHasPast = React.useMemo(() => {
    const { past } = partitionByTimeline(flights);
    return past.length > 0;
  }, [flights]);

  const emptyUpcomingOnly =
    scopeFilter === 'upcoming' &&
    filteredUpcoming.length === 0 &&
    !hasFilterControlsActive &&
    catalogHasPast;

  const emptyFilteredResult = !hasVisibleFlights && hasFilterControlsActive;

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  const handleStatusFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
  };

  const handleScopeChange = (_event, newScope) => {
    if (newScope) {
      setScopeFilter(newScope);
      setMobilePastExpanded(false);
    }
  };

  const handleYearChange = (event) => {
    const value = event.target.value;
    setYearFilter(value);
    if (value !== 'all') {
      setScopeFilter('all');
    }
    setMobilePastExpanded(false);
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setYearFilter('all');
    setScopeFilter('upcoming');
    setMobilePastExpanded(false);
  };

  const handleViewPast = () => {
    setScopeFilter('past');
  };

  const handleViewAllPast = () => {
    if (filteredPast.length > 1) {
      firstHiddenPastIdRef.current = filteredPast[1]._id;
      setFocusFlightId(filteredPast[1]._id);
    }
    setMobilePastExpanded(true);
  };

  const handleFocusConsumed = React.useCallback(() => {
    setFocusFlightId(null);
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const updatedFlights = await refreshFlights();
      const sorted = [...updatedFlights].sort(
        (a, b) => new Date(b.flight_date) - new Date(a.flight_date),
      );
      setFlights(sorted);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack spacing={2}>
          <OutlinedInput
            inputRef={searchInputRef}
            placeholder="Search flights by name..."
            value={searchQuery}
            onChange={handleSearchChange}
            inputProps={{ 'aria-label': 'Search flights by name' }}
            startAdornment={
              <InputAdornment position="start">
                <MagnifyingGlassIcon fontSize="var(--icon-fontSize-md)" />
              </InputAdornment>
            }
            sx={{
              maxWidth: '500px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }}
          />

          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel id="flights-year-label">Year</InputLabel>
              <Select
                labelId="flights-year-label"
                label="Year"
                value={yearFilter}
                onChange={handleYearChange}
                inputProps={{ 'aria-label': 'Year' }}
              >
                <MenuItem value="all">All years</MenuItem>
                {yearOptions.map((year) => (
                  <MenuItem key={year} value={year}>
                    {year}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <ToggleButtonGroup
              exclusive
              size="small"
              value={scopeFilter}
              onChange={handleScopeChange}
              aria-label="Flight timeline scope"
            >
              <ToggleButton value="upcoming" aria-label={`Upcoming (${scopeCounts.upcoming})`}>
                Upcoming ({scopeCounts.upcoming})
              </ToggleButton>
              <ToggleButton value="past" aria-label={`Past (${scopeCounts.past})`}>
                Past ({scopeCounts.past})
              </ToggleButton>
              <ToggleButton value="all" aria-label={`All (${scopeCounts.all})`}>
                All ({scopeCounts.all})
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>

          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center', flexWrap: 'nowrap', overflowX: 'auto' }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
              Status:
            </Typography>
            <Chip
              label="All"
              onClick={() => handleStatusFilterChange('all')}
              color={statusFilter === 'all' ? 'primary' : 'default'}
              variant={statusFilter === 'all' ? 'filled' : 'outlined'}
              sx={{ cursor: 'pointer', flexShrink: 0 }}
            />
            <Chip
              label="Active"
              onClick={() => handleStatusFilterChange('active')}
              color={statusFilter === 'active' ? 'success' : 'default'}
              variant={statusFilter === 'active' ? 'filled' : 'outlined'}
              sx={{ cursor: 'pointer', flexShrink: 0 }}
            />
            <Chip
              label="Completed"
              onClick={() => handleStatusFilterChange('completed')}
              color={statusFilter === 'completed' ? 'info' : 'default'}
              variant={statusFilter === 'completed' ? 'filled' : 'outlined'}
              sx={{ cursor: 'pointer', flexShrink: 0 }}
            />
            <Box sx={{ flex: 1 }} />
            <Button
              startIcon={<ArrowClockwiseIcon />}
              variant="outlined"
              size="small"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </Stack>
        </Stack>
      </Box>

      {flights.length === 0 ? (
        <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
          No flights found. Flights will appear here once they are loaded.
        </Box>
      ) : emptyUpcomingOnly ? (
        <Box role="status" sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            No upcoming flights to show.
          </Typography>
          <Button size="small" onClick={handleViewPast}>
            View past flights
          </Button>
        </Box>
      ) : emptyFilteredResult ? (
        <Box role="status" sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            No flights match your search criteria. Try adjusting your filters.
          </Typography>
          <Button size="small" onClick={handleClearFilters}>
            Clear filters
          </Button>
        </Box>
      ) : !hasVisibleFlights ? (
        <Box role="status" sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
          No flights match the current view.
        </Box>
      ) : (
        <Stack spacing={3} sx={{ px: 2, pb: 2 }}>
          {displayedUpcoming.length > 0 && (
            <Stack spacing={2}>
              {(scopeFilter === 'all' || scopeFilter === 'upcoming') && (
                <Typography component="h2" variant="h6" sx={{ fontWeight: 600 }}>
                  Upcoming ({displayedUpcoming.length})
                </Typography>
              )}
              <FlightCardGrid
                flights={displayedUpcoming}
                focusFlightId={focusFlightId}
                onFocused={handleFocusConsumed}
              />
            </Stack>
          )}

          {displayedPast.length > 0 && (
            <Stack spacing={2}>
              {scopeFilter === 'all' && (
                <Typography component="h2" variant="h6" sx={{ fontWeight: 600 }}>
                  Past ({filteredPast.length})
                </Typography>
              )}
              <FlightCardGrid
                flights={displayedPast}
                focusFlightId={focusFlightId}
                onFocused={handleFocusConsumed}
              />
              {hiddenPastCount > 0 && (
                <Button variant="text" onClick={handleViewAllPast}>
                  View all {filteredPast.length} past flights
                </Button>
              )}
            </Stack>
          )}

          {hasFilterControlsActive && hasVisibleFlights && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button size="small" onClick={handleClearFilters}>
                Clear filters
              </Button>
            </Box>
          )}
        </Stack>
      )}
    </Stack>
  );
}