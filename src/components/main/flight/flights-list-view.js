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

const TOUCH_TARGET_HEIGHT = { xs: 44, md: 40 };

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
  p: '2px',
};

const SECONDARY_ACTION_BUTTON_SX = {
  minHeight: TOUCH_TARGET_HEIGHT,
  fontSize: (theme) => theme.typography.button.fontSize,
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
  const isPhoneToolbar = useMediaQuery(theme.breakpoints.down('sm'));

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
  const upcomingScopeButtonRef = React.useRef(null);
  const pastScopeButtonRef = React.useRef(null);
  const shouldFocusPastScopeRef = React.useRef(false);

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
    if (scopeFilter === 'past' && shouldFocusPastScopeRef.current) {
      shouldFocusPastScopeRef.current = false;
      requestAnimationFrame(() => {
        pastScopeButtonRef.current?.focus();
      });
    }
  }, [scopeFilter]);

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

  const filterParams = React.useMemo(
    () => ({
      search: debouncedSearch,
      status: statusFilter,
      year: yearFilter,
    }),
    [debouncedSearch, statusFilter, yearFilter],
  );

  const filteredFlights = React.useMemo(
    () => applyFlightFilters(flights, filterParams),
    [flights, filterParams],
  );

  const scopeCounts = React.useMemo(
    () => getScopeCounts(filteredFlights),
    [filteredFlights],
  );

  const yearOptions = React.useMemo(() => getFlightYears(flights), [flights]);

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

  const pastHiddenByUpcomingScope =
    scopeFilter === 'upcoming' &&
    filteredUpcoming.length === 0 &&
    filteredPast.length > 0 &&
    hasFilterControlsActive;

  const emptyFilteredResult =
    !hasVisibleFlights && hasFilterControlsActive && !pastHiddenByUpcomingScope;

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
    requestAnimationFrame(() => {
      upcomingScopeButtonRef.current?.focus();
    });
  };

  const handleViewPast = () => {
    shouldFocusPastScopeRef.current = true;
    setScopeFilter('past');
  };

  const handleViewAllPast = () => {
    if (filteredPast.length > 1) {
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

  const showToolbarClear = hasFilterControlsActive && hasVisibleFlights;

  const renderClearFiltersButton = (extraSx = {}) => (
    <Button
      onClick={handleClearFilters}
      sx={{
        ...SECONDARY_ACTION_BUTTON_SX,
        flexShrink: 0,
        visibility: showToolbarClear ? 'visible' : 'hidden',
        ...extraSx,
      }}
    >
      Clear filters
    </Button>
  );

  const controlHeightSx = {
    height: TOUCH_TARGET_HEIGHT,
    minHeight: TOUCH_TARGET_HEIGHT,
    boxSizing: 'border-box',
  };

  const scopeToggleSx = {
    ...(isPhoneToolbar
      ? { width: '100%', flex: 'none' }
      : { width: 'auto', flex: 'none', alignSelf: 'flex-start' }),
    maxWidth: '100%',
    minWidth: 0,
    p: 0,
    gap: 0,
    boxSizing: 'border-box',
    height: TOUCH_TARGET_HEIGHT,
    minHeight: TOUCH_TARGET_HEIGHT,
    maxHeight: TOUCH_TARGET_HEIGHT,
    overflow: 'hidden',
    '& .MuiToggleButton-root': {
      flex: { xs: '1 1 auto', md: 'none' },
      minWidth: { xs: 0, md: 'auto' },
      textTransform: 'none',
      whiteSpace: 'nowrap',
      height: '100%',
      minHeight: 0,
      maxHeight: 'none',
      fontSize: theme.typography.button.fontSize,
      lineHeight: 1.25,
      px: { xs: '6px', md: 1.5 },
      py: 0,
      border: 0,
      borderRadius: 0,
      '&.Mui-selected': {
        border: 0,
      },
    },
    '& .MuiToggleButtonGroup-grouped.Mui-selected + .MuiToggleButtonGroup-grouped.Mui-selected':
      {
        borderLeft: 0,
      },
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: '100%', overflowX: 'clip' }}>
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', maxWidth: '100%' }}>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}
          >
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
                flex: 1,
                maxWidth: { sm: '500px' },
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                ...controlHeightSx,
                alignItems: 'center',
                '& .MuiOutlinedInput-input': {
                  py: 0,
                  boxSizing: 'border-box',
                },
              }}
            />
            <Button
              startIcon={<ArrowClockwiseIcon />}
              variant="outlined"
              onClick={handleRefresh}
              disabled={isRefreshing}
              sx={{
                flexShrink: 0,
                ...controlHeightSx,
                fontSize: theme.typography.button.fontSize,
              }}
            >
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </Stack>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{
              alignItems: { xs: 'stretch', sm: 'flex-end' },
              width: '100%',
              minWidth: 0,
            }}
          >
            <FormControl
              sx={{
                minWidth: { sm: 120 },
                width: { xs: '100%', sm: 'auto' },
                flexShrink: 0,
              }}
            >
              <InputLabel id="flights-year-label">Year</InputLabel>
              <Select
                labelId="flights-year-label"
                label="Year"
                value={yearFilter}
                onChange={handleYearChange}
                inputProps={{ 'aria-label': 'Year' }}
                sx={{
                  ...controlHeightSx,
                  fontSize: theme.typography.button.fontSize,
                  '& .MuiSelect-select': {
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: 'unset',
                    py: 0,
                    height: '100%',
                    boxSizing: 'border-box',
                  },
                }}
              >
                <MenuItem value="all">All years</MenuItem>
                {yearOptions.map((year) => (
                  <MenuItem key={year} value={year}>
                    {year}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {isPhoneToolbar ? (
              <ToggleButtonGroup
                exclusive
                value={scopeFilter}
                onChange={handleScopeChange}
                aria-label="Flight timeline scope"
                sx={scopeToggleSx}
              >
                <ToggleButton
                  ref={upcomingScopeButtonRef}
                  value="upcoming"
                  aria-label={`Upcoming (${scopeCounts.upcoming})`}
                >
                  Upcoming ({scopeCounts.upcoming})
                </ToggleButton>
                <ToggleButton
                  ref={pastScopeButtonRef}
                  value="past"
                  aria-label={`Past (${scopeCounts.past})`}
                >
                  Past ({scopeCounts.past})
                </ToggleButton>
                <ToggleButton value="all" aria-label={`All (${scopeCounts.all})`}>
                  All ({scopeCounts.all})
                </ToggleButton>
              </ToggleButtonGroup>
            ) : (
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  width: { sm: 'auto' },
                  minWidth: 0,
                  flex: { sm: 1 },
                  alignItems: 'center',
                }}
              >
                <ToggleButtonGroup
                  exclusive
                  value={scopeFilter}
                  onChange={handleScopeChange}
                  aria-label="Flight timeline scope"
                  sx={scopeToggleSx}
                >
                  <ToggleButton
                    ref={upcomingScopeButtonRef}
                    value="upcoming"
                    aria-label={`Upcoming (${scopeCounts.upcoming})`}
                  >
                    Upcoming ({scopeCounts.upcoming})
                  </ToggleButton>
                  <ToggleButton
                    ref={pastScopeButtonRef}
                    value="past"
                    aria-label={`Past (${scopeCounts.past})`}
                  >
                    Past ({scopeCounts.past})
                  </ToggleButton>
                  <ToggleButton value="all" aria-label={`All (${scopeCounts.all})`}>
                    All ({scopeCounts.all})
                  </ToggleButton>
                </ToggleButtonGroup>
                {renderClearFiltersButton({ ml: { md: 'auto' } })}
              </Stack>
            )}
          </Stack>

          <Stack spacing={0.5}>
            {isPhoneToolbar ? (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  ...controlHeightSx,
                }}
              >
                <Typography variant="body2" color="text.secondary" component="span">
                  Status:
                </Typography>
                {renderClearFiltersButton()}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary" component="span">
                Status:
              </Typography>
            )}
            <Stack
              direction="row"
              spacing={1}
              role="group"
              aria-label="Status"
              sx={{ alignItems: 'center', flexWrap: 'nowrap', overflowX: 'auto' }}
            >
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
            </Stack>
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
          <Button onClick={handleViewPast} sx={SECONDARY_ACTION_BUTTON_SX}>
            View past flights
          </Button>
        </Box>
      ) : pastHiddenByUpcomingScope ? (
        <Box role="status" sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            {filteredPast.length === 1
              ? 'No upcoming flights match your filters, but 1 past flight does.'
              : `No upcoming flights match your filters, but ${filteredPast.length} past flights do.`}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button onClick={handleViewPast} sx={SECONDARY_ACTION_BUTTON_SX}>
              View past flights
            </Button>
            <Button variant="outlined" onClick={handleClearFilters} sx={SECONDARY_ACTION_BUTTON_SX}>
              Clear filters
            </Button>
          </Stack>
        </Box>
      ) : emptyFilteredResult ? (
        <Box role="status" sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            No flights match your search criteria. Try adjusting your filters.
          </Typography>
          <Button onClick={handleClearFilters} sx={SECONDARY_ACTION_BUTTON_SX}>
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
              {(scopeFilter === 'all' || scopeFilter === 'past') && (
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
                <Button variant="text" onClick={handleViewAllPast} sx={SECONDARY_ACTION_BUTTON_SX}>
                  View all {filteredPast.length} past flights
                </Button>
              )}
            </Stack>
          )}
        </Stack>
      )}
    </Stack>
  );
}