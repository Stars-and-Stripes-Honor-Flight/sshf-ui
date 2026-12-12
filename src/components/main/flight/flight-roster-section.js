'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { ACTIVITY_PRESETS, ACTIVITY_PRESET_LABELS } from '@/components/main/flight/column-configs';
import { FlightDetailsGrid } from '@/components/main/flight/flight-details-grid';
import {
  filterPairs,
  sortPairs,
  getUniqueAssignedCallers,
  getTrainingTypeOptions,
  flightHasBothPlanes,
} from '@/components/main/flight/roster-helpers';
import { CREW_POSITION_OPTIONS } from '@/components/main/flight/flight-roster-controls-storage';

function rosterFiltersActive({
  nameFilter,
  statusFilter,
  busFilter,
  crewFilter,
  planeFilter,
  effectivePlaneFilter,
  assignedCallerFilter,
  noGuardianOnly,
  activityPreset,
  trainingTypeFilter,
  missingMailOnly,
}) {
  return (
    nameFilter.trim() !== '' ||
    statusFilter !== 'all' ||
    busFilter !== 'all' ||
    crewFilter !== 'all' ||
    (effectivePlaneFilter !== 'all' && planeFilter !== 'all') ||
    assignedCallerFilter !== 'all' ||
    noGuardianOnly ||
    (activityPreset === ACTIVITY_PRESETS.TRAINING && trainingTypeFilter.length > 0) ||
    (activityPreset === ACTIVITY_PRESETS.MAIL_CALL && missingMailOnly)
  );
}

export function FlightRosterSection({
  pairs,
  flightId,
  flightName,
  canWriteRecords,
  isCompleted,
  nameFilter,
  setNameFilter,
  statusFilter,
  setStatusFilter,
  busFilter,
  setBusFilter,
  crewFilter,
  setCrewFilter,
  planeFilter,
  setPlaneFilter,
  assignedCallerFilter,
  setAssignedCallerFilter,
  noGuardianOnly,
  setNoGuardianOnly,
  trainingTypeFilter,
  setTrainingTypeFilter,
  trainingGuardiansFocus,
  setTrainingGuardiansFocus,
  missingMailOnly,
  setMissingMailOnly,
  sortBy,
  setSortBy,
  activityPreset,
  setActivityPreset,
  onResetRosterFilters,
  onUpdatePerson,
  onPairingComplete,
}) {
  const showPlaneFilter = flightHasBothPlanes(pairs);
  const effectivePlaneFilter = showPlaneFilter ? planeFilter : 'all';

  const filteredPairs = React.useMemo(
    () =>
      filterPairs(pairs, {
        nameFilter,
        statusFilter,
        busFilter,
        crewFilter,
        planeFilter: effectivePlaneFilter,
        assignedCallerFilter,
        noGuardianOnly,
        trainingTypeFilter: activityPreset === ACTIVITY_PRESETS.TRAINING ? trainingTypeFilter : [],
        missingMailOnly: activityPreset === ACTIVITY_PRESETS.MAIL_CALL && missingMailOnly,
      }),
    [
      pairs,
      nameFilter,
      statusFilter,
      busFilter,
      crewFilter,
      effectivePlaneFilter,
      assignedCallerFilter,
      noGuardianOnly,
      activityPreset,
      trainingTypeFilter,
      missingMailOnly,
    ]
  );

  const sortedPairs = React.useMemo(() => sortPairs(filteredPairs, sortBy), [filteredPairs, sortBy]);

  const filtersActive = rosterFiltersActive({
    nameFilter,
    statusFilter,
    busFilter,
    crewFilter,
    planeFilter,
    effectivePlaneFilter,
    assignedCallerFilter,
    noGuardianOnly,
    activityPreset,
    trainingTypeFilter,
    missingMailOnly,
  });

  const showingLine = filtersActive
    ? `Showing ${filteredPairs.length} of ${pairs.length} pairs`
    : `Showing all ${pairs.length} pairs`;

  const allBuses = React.useMemo(
    () =>
      Array.from(
        new Set(pairs.flatMap((p) => p.people.map((person) => person.bus)).filter((bus) => bus && bus !== 'None'))
      ).sort(),
    [pairs]
  );

  const allCallers = React.useMemo(() => getUniqueAssignedCallers(pairs), [pairs]);
  const trainingTypeOptions = React.useMemo(() => getTrainingTypeOptions(pairs), [pairs]);

  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            {showingLine}
          </Typography>

          <Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
              <Typography variant="h6" sx={{ fontWeight: 600, minWidth: 'fit-content' }}>
                Roster controls
              </Typography>
              <TextField
                select
                size="small"
                label="Columns"
                value={activityPreset}
                onChange={(e) => setActivityPreset(e.target.value)}
                sx={{ minWidth: 140 }}
              >
                {Object.values(ACTIVITY_PRESETS).map((preset) => (
                  <MenuItem key={preset} value={preset}>
                    {ACTIVITY_PRESET_LABELS[preset]}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Sort by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="name">Veteran name A–Z</MenuItem>
                <MenuItem value="guardianName">Guardian last name A–Z</MenuItem>
                <MenuItem value="bus">Bus</MenuItem>
                <MenuItem value="assignment">Assignment</MenuItem>
                <MenuItem value="group">Flight group</MenuItem>
                <MenuItem value="medExprnc">Med Exp.</MenuItem>
                <MenuItem value="status">Status</MenuItem>
                <MenuItem value="seat">Seat</MenuItem>
              </TextField>
              <Button
                variant="outlined"
                size="small"
                onClick={onResetRosterFilters}
                sx={{
                  alignSelf: { xs: 'stretch', sm: 'center' },
                  whiteSpace: 'nowrap',
                }}
              >
                Reset filters
              </Button>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              {activityPreset === ACTIVITY_PRESETS.TRAINING && (
                <>
                  <Chip
                    label="Guardians focus"
                    clickable
                    color={trainingGuardiansFocus ? 'primary' : 'default'}
                    variant={trainingGuardiansFocus ? 'filled' : 'outlined'}
                    aria-pressed={trainingGuardiansFocus}
                    onClick={() => setTrainingGuardiansFocus((current) => !current)}
                    sx={{ alignSelf: 'center' }}
                  />
                  <TextField
                    select
                    size="small"
                    label="Training type"
                    value={trainingTypeFilter}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTrainingTypeFilter(typeof value === 'string' ? value.split(',') : value);
                    }}
                    SelectProps={{
                      multiple: true,
                      displayEmpty: true,
                      renderValue: (selected) => (selected.length === 0 ? 'All types' : selected.join(', ')),
                    }}
                    sx={{ minWidth: 180 }}
                  >
                    {trainingTypeOptions.map((type) => (
                      <MenuItem key={type} value={type}>
                        {type}
                      </MenuItem>
                    ))}
                  </TextField>
                </>
              )}
              {activityPreset === ACTIVITY_PRESETS.MAIL_CALL && (
                <Chip
                  label="Missing mail only"
                  clickable
                  color={missingMailOnly ? 'primary' : 'default'}
                  variant={missingMailOnly ? 'filled' : 'outlined'}
                  aria-pressed={missingMailOnly}
                  onClick={() => setMissingMailOnly((current) => !current)}
                  sx={{ alignSelf: 'center' }}
                />
              )}
              <TextField
                placeholder="Search by name, phone, or city..."
                size="small"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                sx={{ flex: 1, minWidth: 200 }}
                InputProps={{
                  endAdornment: nameFilter ? (
                    <InputAdornment position="end">
                      <IconButton size="small" aria-label="Clear search" onClick={() => setNameFilter('')} edge="end">
                        <XIcon size={16} />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                }}
              />
              <TextField select size="small" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} sx={{ minWidth: 140 }}>
                <MenuItem value="all">All Statuses</MenuItem>
                <MenuItem value="ok">OK Only</MenuItem>
                <MenuItem value="issues">Issues Only</MenuItem>
                <MenuItem value="nofly">No Fly</MenuItem>
              </TextField>
              <Chip
                label="No guardian"
                clickable
                color={noGuardianOnly ? 'primary' : 'default'}
                variant={noGuardianOnly ? 'filled' : 'outlined'}
                aria-pressed={noGuardianOnly}
                onClick={() => setNoGuardianOnly((current) => !current)}
                sx={{ alignSelf: 'center' }}
              />
              <TextField select size="small" value={busFilter} onChange={(e) => setBusFilter(e.target.value)} sx={{ minWidth: 140 }}>
                <MenuItem value="all">All Buses</MenuItem>
                {allBuses.map((bus) => (
                  <MenuItem key={bus} value={bus}>
                    {bus}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                value={crewFilter}
                onChange={(e) => setCrewFilter(e.target.value)}
                sx={{ minWidth: 140 }}
                inputProps={{
                  'aria-label': 'Crew',
                }}
              >
                <MenuItem value="all">All Passengers</MenuItem>
                <MenuItem value="any">Any crew</MenuItem>
                {CREW_POSITION_OPTIONS.map((position) => (
                  <MenuItem key={position} value={position}>
                    {position}
                  </MenuItem>
                ))}
              </TextField>
              {showPlaneFilter && (
                <TextField
                  select
                  size="small"
                  value={planeFilter}
                  onChange={(e) => setPlaneFilter(e.target.value)}
                  sx={{ minWidth: 140 }}
                  inputProps={{
                    'aria-label': 'Plane',
                  }}
                >
                  <MenuItem value="all">All Planes</MenuItem>
                  <MenuItem value="Alpha">Alpha</MenuItem>
                  <MenuItem value="Bravo">Bravo</MenuItem>
                  <MenuItem value="None">None</MenuItem>
                </TextField>
              )}
              <TextField
                select
                size="small"
                value={assignedCallerFilter}
                onChange={(e) => setAssignedCallerFilter(e.target.value)}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="all">All callers</MenuItem>
                {allCallers.map((caller) => (
                  <MenuItem key={caller} value={caller}>
                    {caller}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Stack>

          <FlightDetailsGrid
            pairs={sortedPairs}
            onUpdate={onUpdatePerson}
            nameFilter={nameFilter}
            statusFilter={statusFilter}
            busFilter={busFilter}
            onPairingComplete={onPairingComplete}
            flightId={flightId}
            flightName={flightName}
            activityPreset={activityPreset}
            guardiansFocus={activityPreset === ACTIVITY_PRESETS.TRAINING && trainingGuardiansFocus}
            readOnly={!canWriteRecords || isCompleted}
          />
        </Stack>
      </CardContent>
    </Card>
  );
}