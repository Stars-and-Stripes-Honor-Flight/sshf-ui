'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import { GridFiltersSheet } from '@/components/core/grid/grid-filters-sheet';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { CREW_POSITION_OPTIONS } from '@/components/main/flight/flight-roster-controls-storage';
import { ROSTER_SORT_OPTIONS } from '@/components/main/flight/roster-toolbar-helpers';
import { TOUCH_ICON_BUTTON_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

function FiltersBody({
  isBottomSheet,
  statusFilter,
  onStatusFilterChange,
  scopeIsIssues,
  crewFilter,
  onCrewFilterChange,
  assignedCallerFilter,
  onAssignedCallerFilterChange,
  callers,
  showPlaneFilter,
  planeFilter,
  onPlaneFilterChange,
  sortBy,
  onSortByChange,
}) {
  const statusValue = scopeIsIssues && statusFilter === 'issues' ? 'all' : statusFilter;

  return (
    <Stack spacing={2}>
      {isBottomSheet ? (
        <FormControl fullWidth sx={TOUCH_TARGET_SX}>
          <InputLabel id="roster-filters-sort-label">Sort by</InputLabel>
          <Select
            labelId="roster-filters-sort-label"
            label="Sort by"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            inputProps={{ 'aria-label': 'Sort by' }}
          >
            {ROSTER_SORT_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      ) : null}

      {isBottomSheet ? (
        <Stack spacing={2}>
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth sx={TOUCH_TARGET_SX}>
              <InputLabel id="roster-filters-status-label">Status</InputLabel>
              <Select
                labelId="roster-filters-status-label"
                label="Status"
                value={statusValue}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                inputProps={{ 'aria-label': 'Status' }}
              >
                <MenuItem value="all">All Statuses</MenuItem>
                <MenuItem value="ok">OK Only</MenuItem>
                <MenuItem value="nofly">No Fly</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth sx={TOUCH_TARGET_SX}>
              <InputLabel id="roster-filters-passengers-mobile-label">Passengers</InputLabel>
              <Select
                labelId="roster-filters-passengers-mobile-label"
                label="Passengers"
                value={crewFilter === 'any' ? 'any' : crewFilter === 'all' ? 'all' : 'all'}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === 'all') onCrewFilterChange('all');
                  else if (value === 'any') onCrewFilterChange('any');
                }}
                inputProps={{ 'aria-label': 'Passengers' }}
              >
                <MenuItem value="all">All Passengers</MenuItem>
                <MenuItem value="any">Any crew</MenuItem>
              </Select>
            </FormControl>
          </Stack>
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth sx={TOUCH_TARGET_SX}>
              <InputLabel id="roster-filters-crew-mobile-label">Crew</InputLabel>
              <Select
                labelId="roster-filters-crew-mobile-label"
                label="Crew"
                value={CREW_POSITION_OPTIONS.includes(crewFilter) ? crewFilter : 'all'}
                onChange={(e) => {
                  const value = e.target.value;
                  onCrewFilterChange(value === 'all' ? 'all' : value);
                }}
                inputProps={{ 'aria-label': 'Crew' }}
              >
                <MenuItem value="all">All crew positions</MenuItem>
                {CREW_POSITION_OPTIONS.map((position) => (
                  <MenuItem key={position} value={position}>
                    {position}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {showPlaneFilter ? (
              <FormControl fullWidth sx={TOUCH_TARGET_SX}>
                <InputLabel id="roster-filters-plane-label">Plane</InputLabel>
                <Select
                  labelId="roster-filters-plane-label"
                  label="Plane"
                  value={planeFilter}
                  onChange={(e) => onPlaneFilterChange(e.target.value)}
                  inputProps={{ 'aria-label': 'Plane' }}
                >
                  <MenuItem value="all">All Planes</MenuItem>
                  <MenuItem value="Alpha">Alpha</MenuItem>
                  <MenuItem value="Bravo">Bravo</MenuItem>
                  <MenuItem value="None">None</MenuItem>
                </Select>
              </FormControl>
            ) : (
              <Box sx={{ flex: 1 }} />
            )}
          </Stack>
          <FormControl fullWidth sx={TOUCH_TARGET_SX}>
            <InputLabel id="roster-filters-caller-label">Caller</InputLabel>
            <Select
              labelId="roster-filters-caller-label"
              label="Caller"
              value={assignedCallerFilter}
              onChange={(e) => onAssignedCallerFilterChange(e.target.value)}
              inputProps={{ 'aria-label': 'Caller' }}
            >
              <MenuItem value="all">All callers</MenuItem>
              {callers.map((caller) => (
                <MenuItem key={caller} value={caller}>
                  {caller}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 2,
          }}
        >
          <FormControl fullWidth sx={TOUCH_TARGET_SX}>
            <InputLabel id="roster-filters-status-label">Status</InputLabel>
            <Select
              labelId="roster-filters-status-label"
              label="Status"
              value={statusValue}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              inputProps={{ 'aria-label': 'Status' }}
            >
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="ok">OK Only</MenuItem>
              <MenuItem value="nofly">No Fly</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth sx={TOUCH_TARGET_SX}>
            <InputLabel id="roster-filters-passengers-label">Passengers</InputLabel>
            <Select
              labelId="roster-filters-passengers-label"
              label="Passengers"
              value={crewFilter === 'any' ? 'any' : crewFilter === 'all' ? 'all' : 'all'}
              onChange={(e) => {
                const value = e.target.value;
                if (value === 'all') onCrewFilterChange('all');
                else if (value === 'any') onCrewFilterChange('any');
              }}
              inputProps={{ 'aria-label': 'Passengers' }}
            >
              <MenuItem value="all">All Passengers</MenuItem>
              <MenuItem value="any">Any crew</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth sx={TOUCH_TARGET_SX}>
            <InputLabel id="roster-filters-crew-label">Crew</InputLabel>
            <Select
              labelId="roster-filters-crew-label"
              label="Crew"
              value={CREW_POSITION_OPTIONS.includes(crewFilter) ? crewFilter : 'all'}
              onChange={(e) => {
                const value = e.target.value;
                onCrewFilterChange(value === 'all' ? 'all' : value);
              }}
              inputProps={{ 'aria-label': 'Crew' }}
            >
              <MenuItem value="all">All crew positions</MenuItem>
              {CREW_POSITION_OPTIONS.map((position) => (
                <MenuItem key={position} value={position}>
                  {position}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {showPlaneFilter ? (
            <FormControl fullWidth sx={TOUCH_TARGET_SX}>
              <InputLabel id="roster-filters-plane-label">Plane</InputLabel>
              <Select
                labelId="roster-filters-plane-label"
                label="Plane"
                value={planeFilter}
                onChange={(e) => onPlaneFilterChange(e.target.value)}
                inputProps={{ 'aria-label': 'Plane' }}
              >
                <MenuItem value="all">All Planes</MenuItem>
                <MenuItem value="Alpha">Alpha</MenuItem>
                <MenuItem value="Bravo">Bravo</MenuItem>
                <MenuItem value="None">None</MenuItem>
              </Select>
            </FormControl>
          ) : (
            <Box />
          )}
          <FormControl fullWidth sx={{ gridColumn: '1 / -1', ...TOUCH_TARGET_SX }}>
            <InputLabel id="roster-filters-caller-label">Caller</InputLabel>
            <Select
              labelId="roster-filters-caller-label"
              label="Caller"
              value={assignedCallerFilter}
              onChange={(e) => onAssignedCallerFilterChange(e.target.value)}
              inputProps={{ 'aria-label': 'Caller' }}
            >
              <MenuItem value="all">All callers</MenuItem>
              {callers.map((caller) => (
                <MenuItem key={caller} value={caller}>
                  {caller}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      )}
    </Stack>
  );
}

export function RosterFiltersPanel({
  open,
  anchorEl,
  onClose,
  filtersButtonRef,
  filteredCount,
  activeSecondaryFilterCount,
  onResetSecondary,
  scopeIsIssues,
  statusFilter,
  onStatusFilterChange,
  crewFilter,
  onCrewFilterChange,
  assignedCallerFilter,
  onAssignedCallerFilterChange,
  callers,
  showPlaneFilter,
  planeFilter,
  onPlaneFilterChange,
  sortBy,
  onSortByChange,
}) {
  const theme = useTheme();
  const isBottomSheet = useMediaQuery(theme.breakpoints.down('md'));

  const bodyProps = {
    isBottomSheet,
    statusFilter,
    onStatusFilterChange,
    scopeIsIssues,
    crewFilter,
    onCrewFilterChange,
    assignedCallerFilter,
    onAssignedCallerFilterChange,
    callers,
    showPlaneFilter,
    planeFilter,
    onPlaneFilterChange,
    sortBy,
    onSortByChange,
  };

  const headerSubtitle = isBottomSheet
    ? `${activeSecondaryFilterCount} active`
    : `${activeSecondaryFilterCount} active · applied as you choose`;

  const handleClose = () => {
    onClose();
    if (filtersButtonRef?.current) {
      filtersButtonRef.current.focus();
    }
  };

  return (
    <GridFiltersSheet
      open={open}
      onClose={handleClose}
      title="Filters"
      onApply={() => {
        handleClose();
      }}
    >
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          {headerSubtitle}
        </Typography>
        <FiltersBody {...bodyProps} />
        <Stack direction={isBottomSheet ? 'column' : 'row'} spacing={1}>
          <Button variant="outlined" fullWidth={isBottomSheet} onClick={onResetSecondary} sx={TOUCH_TARGET_SX}>
            Reset
          </Button>
          <Button variant="contained" fullWidth={isBottomSheet} onClick={handleClose} sx={TOUCH_TARGET_SX}>
            {isBottomSheet ? `Show ${filteredCount} pairs` : 'Done'}
          </Button>
        </Stack>
      </Stack>
    </GridFiltersSheet>
  );
}