'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { config } from '@/config';
import { ApiTable } from '@/components/core/table/api-table';
import { Option } from '@/components/core/option';
import { searchColumns } from '@/components/main/search/search-columns';
import { SearchCardView } from '@/components/main/search/search-card-view';
import { focusOnDesktop } from '@/lib/focus-on-desktop';
import { getFlights, formatFlightNameForDisplay } from '@/lib/flights';
import { isValidPhoneSearchTerm } from '@/lib/phone-search';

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

function FilterSelect({ label, value, options, onChange, disabled = false }) {
  return (
    <FormControl size="medium" sx={{ minWidth: label === 'Status' ? 124 : 160 }} disabled={disabled}>
      <Select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        inputProps={{ 'aria-label': label }}
        renderValue={(selected) => {
          const prefix = label === 'Flight' ? 'Flight:' : 'Status:';
          const selectedValue =
            label === 'Flight' && selected === 'All' ? 'All flights' : selected;

          return (
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', columnGap: 1 }}>
              <Box component="span" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                {prefix}
              </Box>
              {'\u00a0'}
              <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
                {selectedValue}
              </Box>
            </Box>
          );
        }}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

export function SearchPageView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const searchInputRef = React.useRef(null);
  const [quickSearch, setQuickSearch] = React.useState('');
  const [flights, setFlights] = React.useState([]);
  const [resultCount, setResultCount] = React.useState(0);
  const [filterDrawerOpen, setFilterDrawerOpen] = React.useState(false);

  const status = searchParams.get('status') || 'Active';
  const flight = searchParams.get('flight') || 'All';
  const phoneSearch = searchParams.get('phoneNum') || '';

  const replaceFilterParams = React.useCallback((updates, clear = false) => {
    const params = clear
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search);

    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === '') {
        params.delete(key);
      } else if (key !== 'status' && value === 'All') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    const newUrl = params.toString() ? `?${params.toString()}` : '/search';
    router.replace(newUrl, { scroll: false });
  }, [router]);

  const [searchFilters, setSearchFilters] = React.useState([
    { property: 'lastName', propertyFriendlyName: 'Last Name', filterType: 'text', hidden: true },
    {
      property: 'status',
      propertyFriendlyName: 'Status',
      filterType: 'combo',
      defaultValue: 'Active',
      options: STATUS_OPTIONS.map((value) => <Option key={value} value={value}>{value}</Option>),
    },
    { property: 'phoneNum', propertyFriendlyName: 'Phone', filterType: 'phone', hidden: true },
  ]);

  const [readyToFetch, setReadyToFetch] = React.useState(false);

  const handleQuickSearch = (event) => {
    const value = event.target.value;
    setQuickSearch(value);

    const params = new URLSearchParams(window.location.search);
    if (isValidPhoneSearchTerm(value)) {
      params.delete('lastName');
      params.set('phoneNum', value);
    } else {
      params.delete('phoneNum');
      if (value) params.set('lastName', value);
      else params.delete('lastName');
    }
    const newUrl = params.toString() ? `?${params.toString()}` : '/search';
    router.replace(newUrl, { scroll: false });
  };

  const clearSearch = () => {
    setQuickSearch('');
    const params = new URLSearchParams(window.location.search);
    params.delete('lastName');
    params.delete('phoneNum');
    const newUrl = params.toString() ? `?${params.toString()}` : '/search';
    router.replace(newUrl, { scroll: false });
  };

  const handleStatusChange = (value) => {
    replaceFilterParams({ status: value });
  };

  const handleFlightChange = (value) => {
    if (value === 'All') {
      replaceFilterParams({ flight: undefined });
      return;
    }

    if (status !== 'All') {
      replaceFilterParams({ flight: value, status: 'All' });
    } else {
      replaceFilterParams({ flight: value });
    }
  };

  const clearAll = () => {
    setQuickSearch('');
    replaceFilterParams({}, true);
  };

  React.useEffect(() => {
    document.title = `Veterans & Guardians | ${config.site.name}`;

    const urlSearch = searchParams.get('lastName') || '';
    setQuickSearch(urlSearch);

    const cachedFlights = getFlights();
    setFlights(cachedFlights);
    focusOnDesktop(searchInputRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initialize once from the first URL
  }, []);

  React.useEffect(() => {
    const checkFlights = () => {
      const cachedFlights = getFlights();
      if (cachedFlights.length > 0) setFlights(cachedFlights);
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
    setSearchFilters((previous) => {
      const lastNameFilter = previous.find((filter) => filter.property === 'lastName');
      const statusFilter = previous.find((filter) => filter.property === 'status');
      const phoneFilter = previous.find((filter) => filter.property === 'phoneNum');
      const flightFilter = flights.length > 0
        ? {
            property: 'flight',
            propertyFriendlyName: 'Flight',
            filterType: 'combo',
            options: [
              <Option key="All" value="All">All Flights</Option>,
              ...flights.map((flightOption) => {
                const displayName = formatFlightNameForDisplay(flightOption.name);
                return <Option key={flightOption._id} value={displayName}>{displayName}</Option>;
              }),
            ],
          }
        : null;
      return [lastNameFilter, statusFilter, flightFilter, phoneFilter].filter(Boolean);
    });
  }, [flights]);

  React.useEffect(() => {
    if (searchFilters.length > 0) setReadyToFetch(true);
  }, [searchFilters.length]);

  const flightOptions = [
    { value: 'All', label: 'All flights' },
    ...flights.map((flightOption) => {
      const displayName = formatFlightNameForDisplay(flightOption.name);
      return { value: displayName, label: displayName };
    }),
  ];

  const statusOptions = STATUS_OPTIONS.map((value) => ({
    value,
    label: value,
  }));

  const statusChipLabel =
    status === 'Active'
      ? null
      : status === 'All' && flight !== 'All'
        ? 'Status: All (auto-updated for flight)'
        : `Status: ${status}`;

  const filterCount = [
    status !== 'Active',
    flight !== 'All',
    Boolean(phoneSearch),
  ].filter(Boolean).length;
  const hasActiveFilters =
    status !== 'Active' ||
    flight !== 'All' ||
    Boolean(searchParams.get('lastName')) ||
    Boolean(phoneSearch);

  const filters = (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
      <FilterSelect
        label="Status"
        value={status}
        options={statusOptions}
        onChange={handleStatusChange}
      />
      <FilterSelect
        label="Flight"
        value={flight}
        options={flightOptions}
        onChange={handleFlightChange}
        disabled={flights.length === 0}
      />
    </Stack>
  );

  return (
    <Stack spacing={0}>
      {isMobile ? (
        <Box sx={{ position: 'sticky', top: 0, zIndex: 4, backgroundColor: 'background.paper', p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
          <OutlinedInput
            inputRef={searchInputRef}
            placeholder="Search last name or phone"
            value={quickSearch}
            onChange={handleQuickSearch}
            fullWidth
            startAdornment={
              <InputAdornment position="start">
                <MagnifyingGlassIcon fontSize="var(--icon-fontSize-md)" />
              </InputAdornment>
            }
            endAdornment={
              quickSearch ? (
                <InputAdornment position="end">
                  <IconButton aria-label="Clear search" edge="end" onClick={clearSearch} size="small">
                    <XIcon />
                  </IconButton>
                </InputAdornment>
              ) : null
            }
          />
          <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center', overflowX: 'auto' }}>
            <Button
              variant="outlined"
              onClick={() => setFilterDrawerOpen(true)}
              sx={{
                flexShrink: 0,
                '.dark &': { color: 'primary.300', borderColor: 'primary.300' },
              }}
            >
              Filters ({filterCount})
            </Button>
            {statusChipLabel ? (
              <Chip
                size="small"
                label={statusChipLabel}
                onDelete={() => handleStatusChange('Active')}
              />
            ) : null}
            {flight !== 'All' ? (
              <Chip
                size="small"
                label={`Flight: ${formatFlightNameForDisplay(flight)}`}
                onDelete={() => handleFlightChange('All')}
              />
            ) : null}
            {hasActiveFilters ? (
              <Button
                size="small"
                onClick={clearAll}
                sx={{ flexShrink: 0, '.dark &': { color: 'primary.300' } }}
              >
                Clear all
              </Button>
            ) : null}
            <Typography variant="caption" sx={{ flexShrink: 0, ml: 'auto !important' }}>
              {resultCount} results
            </Typography>
          </Stack>
        </Box>
      ) : (
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <OutlinedInput
              inputRef={searchInputRef}
              placeholder="Search by last name or phone"
              value={quickSearch}
              onChange={handleQuickSearch}
              fullWidth
              startAdornment={
                <InputAdornment position="start">
                  <MagnifyingGlassIcon fontSize="var(--icon-fontSize-md)" />
                </InputAdornment>
              }
              endAdornment={
                quickSearch ? (
                  <InputAdornment position="end">
                    <IconButton aria-label="Clear search" edge="end" onClick={clearSearch} size="small">
                      <XIcon />
                    </IconButton>
                  </InputAdornment>
                ) : null
              }
              sx={{ flex: '1 1 auto', minWidth: 0 }}
            />
            {filters}
          </Stack>
          <Stack direction="row" spacing={1} sx={{ mt: 1.5, alignItems: 'center', minHeight: 32, overflowX: 'auto' }}>
            {statusChipLabel ? (
              <Chip
                size="small"
                label={statusChipLabel}
                onDelete={() => handleStatusChange('Active')}
              />
            ) : null}
            {flight !== 'All' ? (
              <Chip
                size="small"
                label={`Flight: ${formatFlightNameForDisplay(flight)}`}
                onDelete={() => handleFlightChange('All')}
              />
            ) : null}
            {hasActiveFilters ? (
              <Button
                size="small"
                onClick={clearAll}
                sx={{ flexShrink: 0, '.dark &': { color: 'primary.300' } }}
              >
                Clear all
              </Button>
            ) : null}
            <Typography variant="caption" sx={{ ml: 'auto !important', flexShrink: 0 }}>
              {resultCount} results
            </Typography>
          </Stack>
        </Box>
      )}

      <Drawer
        anchor="bottom"
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        PaperProps={{ sx: { borderTopLeftRadius: 16, borderTopRightRadius: 16, p: 2 } }}
      >
        <Typography variant="h6" sx={{ mb: 2 }}>Filters</Typography>
        {filters}
        <Button fullWidth variant="contained" sx={{ mt: 2 }} onClick={() => setFilterDrawerOpen(false)}>
          Apply
        </Button>
      </Drawer>

      <ApiTable
        entity="VeteransAndGuardians"
        entityFriendlyName="Search Veterans & Guardians"
        columns={searchColumns}
        readyToFetch={readyToFetch}
        filters={searchFilters}
        defaultRowsPerPage={25}
        hidePagination
        hideFilters
        mobileCardView={<SearchCardView />}
        onRowsChange={setResultCount}
        stickyHeader
      />
    </Stack>
  );
}
