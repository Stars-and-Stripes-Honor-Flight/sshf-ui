'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { FlightDetailsGrid } from '@/components/main/flight/flight-details-grid';
import { FlightDetailsSummary } from '@/components/main/flight/flight-details-summary';
import { FlightStatsSection } from '@/components/main/flight/flight-stats-section';
import { FlightStopsCard } from '@/components/main/flight/flight-stops-card';
import { RosterFiltersDialog } from '@/components/main/flight/roster-filters-dialog';
import { RosterResultStrip } from '@/components/main/flight/roster-result-strip';
import { RosterToolbar } from '@/components/main/flight/roster-toolbar';
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import {
  filterPairs,
  sortPairs,
  getUniqueAssignedCallers,
  getTrainingTypeOptions,
} from '@/components/main/flight/roster-helpers';

const SECTION_ROSTER = 'roster';
const SECTION_ASSIGNMENTS = 'assignments';
const SECTION_EXPORTS = 'exports';

const TAB_ID_ROSTER = 'flight-details-tab-roster';
const TAB_ID_ASSIGNMENTS = 'flight-details-tab-assignments';
const TAB_ID_EXPORTS = 'flight-details-tab-exports';
const PANEL_ID_ROSTER = 'flight-details-panel-roster';
const PANEL_ID_ASSIGNMENTS = 'flight-details-panel-assignments';
const PANEL_ID_EXPORTS = 'flight-details-panel-exports';

function countSecondaryFilters({
  crewFilter,
  assignedCallerFilter,
  planeFilter,
  showPlaneFilter,
  activityPreset,
  trainingTypeFilter,
  missingMailOnly,
}) {
  let count = 0;
  if (crewFilter !== 'all') count += 1;
  if (assignedCallerFilter !== 'all') count += 1;
  if (showPlaneFilter && planeFilter !== 'all') count += 1;
  if (activityPreset === ACTIVITY_PRESETS.TRAINING && trainingTypeFilter.length > 0) count += 1;
  if (activityPreset === ACTIVITY_PRESETS.MAIL_CALL && missingMailOnly) count += 1;
  return count;
}

export function FlightDetailsLayout({
  flight,
  flightDocument,
  stats,
  pairs,
  assignmentData,
  flightId,
  isCompleted,
  canWriteRecords,
  canManageFlights,
  stopsDirty,
  onStopsSaved,
  onStopsDirtyChange,
  onOpenAddAssignment,
  onPreviewBusMismatchFixes,
  rosterControls,
  onResetRosterFilters,
  onUpdatePerson,
  onPairingComplete,
  detailsLoading,
}) {
  const [section, setSection] = React.useState(SECTION_ROSTER);
  const [filtersAnchorEl, setFiltersAnchorEl] = React.useState(null);
  const filtersOpen = Boolean(filtersAnchorEl);

  const {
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
    activityPreset,
    setActivityPreset,
    showPlaneFilter,
    effectivePlaneFilter,
  } = rosterControls;

  const allBuses = React.useMemo(
    () =>
      Array.from(
        new Set(
          pairs.flatMap((pair) => pair.people.map((person) => person.bus)).filter((bus) => bus && bus !== 'None')
        )
      ).sort(),
    [pairs]
  );

  const callers = React.useMemo(() => getUniqueAssignedCallers(pairs), [pairs]);
  const trainingTypeOptions = React.useMemo(() => getTrainingTypeOptions(pairs), [pairs]);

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

  const secondaryFilterCount = countSecondaryFilters({
    crewFilter,
    assignedCallerFilter,
    planeFilter,
    showPlaneFilter,
    activityPreset,
    trainingTypeFilter,
    missingMailOnly,
  });

  const hasBusMismatch = pairs.some((pair) => pair.busMismatch);
  const assignmentsActive = section === SECTION_ASSIGNMENTS;

  const rosterToolbar = (
    <Stack spacing={1.5}>
      <RosterToolbar
        activityPreset={activityPreset}
        onActivityPresetChange={setActivityPreset}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        nameFilter={nameFilter}
        onNameFilterChange={setNameFilter}
        busFilter={busFilter}
        onBusFilterChange={setBusFilter}
        busOptions={allBuses}
        onOpenFilters={(event) => setFiltersAnchorEl(event.currentTarget)}
        activeSecondaryFilterCount={secondaryFilterCount}
      />
      <RosterResultStrip
        filteredCount={filteredPairs.length}
        onClear={onResetRosterFilters}
        noGuardianOnly={noGuardianOnly}
        onNoGuardianToggle={() => setNoGuardianOnly((current) => !current)}
        busFilter={busFilter}
        onBusFilterClear={() => setBusFilter('all')}
        crewFilter={crewFilter}
        onCrewFilterClear={() => setCrewFilter('all')}
        assignedCallerFilter={assignedCallerFilter}
        onCallerFilterClear={() => setAssignedCallerFilter('all')}
      />
    </Stack>
  );

  return (
    <>
      <FlightDetailsSummary
        pairs={pairs}
        onSelectAssignmentsTab={() => setSection(SECTION_ASSIGNMENTS)}
      />

      {canManageFlights && flightDocument ? (
        <FlightStopsCard
          flight={flightDocument}
          disabled={isCompleted}
          onSaved={onStopsSaved}
          onDirtyChange={onStopsDirtyChange}
        />
      ) : null}

      <Tabs
        value={section}
        onChange={(_event, value) => setSection(value)}
        aria-label="Flight details sections"
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab id={TAB_ID_ROSTER} aria-controls={PANEL_ID_ROSTER} label="Roster" value={SECTION_ROSTER} />
        <Tab
          id={TAB_ID_ASSIGNMENTS}
          aria-controls={PANEL_ID_ASSIGNMENTS}
          label="Assignments & Bus Check"
          value={SECTION_ASSIGNMENTS}
        />
        <Tab id={TAB_ID_EXPORTS} aria-controls={PANEL_ID_EXPORTS} label="Exports & Actions" value={SECTION_EXPORTS} />
      </Tabs>

      <Box
        id={PANEL_ID_ROSTER}
        role="tabpanel"
        aria-labelledby={TAB_ID_ROSTER}
        {...(section !== SECTION_ROSTER ? { inert: '' } : {})}
      >
        <Stack spacing={2} sx={{ pt: 2 }} hidden={section !== SECTION_ROSTER}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Participants ({pairs.length})
          </Typography>
          {rosterToolbar}
          {detailsLoading ? (
            <Typography color="text.secondary">Loading roster…</Typography>
          ) : (
            <FlightDetailsGrid
              pairs={sortedPairs}
              onUpdate={onUpdatePerson}
              nameFilter={nameFilter}
              statusFilter={statusFilter}
              busFilter={busFilter}
              onPairingComplete={onPairingComplete}
              flightId={flightId}
              flightName={flight.name}
              activityPreset={activityPreset}
              guardiansFocus={activityPreset === ACTIVITY_PRESETS.TRAINING && trainingGuardiansFocus}
              readOnly={!canWriteRecords || isCompleted}
              compactRoster
            />
          )}
        </Stack>
      </Box>

      <Box
        id={PANEL_ID_ASSIGNMENTS}
        role="tabpanel"
        aria-labelledby={TAB_ID_ASSIGNMENTS}
        {...(!assignmentsActive ? { inert: '' } : {})}
      >
        <Stack spacing={2} sx={{ pt: 2 }} hidden={!assignmentsActive}>
          {assignmentData ? (
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Assignments
                    </Typography>
                    {canManageFlights ? (
                      <Tooltip title={isCompleted ? 'Flight is completed' : ''} placement="top">
                        <span>
                          <Button
                            variant="contained"
                            size="small"
                            disabled={isCompleted}
                            onClick={onOpenAddAssignment}
                          >
                            Add Veterans from Waitlist
                          </Button>
                        </span>
                      </Tooltip>
                    ) : null}
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flexWrap: 'wrap' }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Veterans Assigned
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {assignmentData.counts.veterans}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Guardians Assigned
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {assignmentData.counts.guardians}
                      </Typography>
                    </Box>
                  </Stack>
                  {assignmentsActive && canWriteRecords && hasBusMismatch ? (
                    <Button variant="outlined" color="warning" onClick={onPreviewBusMismatchFixes}>
                      Fix Bus Mismatches
                    </Button>
                  ) : null}
                </Stack>
              </CardContent>
            </Card>
          ) : null}

          <FlightStatsSection stats={stats} flightId={flightId} />
        </Stack>
      </Box>

      <Box
        id={PANEL_ID_EXPORTS}
        role="tabpanel"
        aria-labelledby={TAB_ID_EXPORTS}
        {...(section !== SECTION_EXPORTS ? { inert: '' } : {})}
      >
        <Stack spacing={2} sx={{ pt: 2 }} hidden={section !== SECTION_EXPORTS}>
          <Typography variant="body2" color="text.secondary">
            Use the flight actions above the tabs for print, export, and complete flight.
          </Typography>
        </Stack>
      </Box>

      <RosterFiltersDialog
        anchorEl={filtersAnchorEl}
        open={filtersOpen}
        onClose={() => setFiltersAnchorEl(null)}
        filteredCount={filteredPairs.length}
        crewFilter={crewFilter}
        onCrewFilterChange={setCrewFilter}
        assignedCallerFilter={assignedCallerFilter}
        onAssignedCallerFilterChange={setAssignedCallerFilter}
        callers={callers}
        showPlaneFilter={showPlaneFilter}
        planeFilter={planeFilter}
        onPlaneFilterChange={setPlaneFilter}
        activityPreset={activityPreset}
        trainingTypeFilter={trainingTypeFilter}
        onTrainingTypeFilterChange={setTrainingTypeFilter}
        trainingTypeOptions={trainingTypeOptions}
        trainingGuardiansFocus={trainingGuardiansFocus}
        onTrainingGuardiansFocusChange={setTrainingGuardiansFocus}
        missingMailOnly={missingMailOnly}
        onMissingMailOnlyChange={setMissingMailOnly}
        busFilter={busFilter}
        onBusFilterClear={() => setBusFilter('all')}
        onCrewFilterClear={() => setCrewFilter('all')}
        onCallerFilterClear={() => setAssignedCallerFilter('all')}
      />
    </>
  );
}

/**
 * Toolbar only, for loading state before roster pairs are available.
 */
export function FlightDetailsRosterToolbarShell({ rosterControls, pairs, onResetRosterFilters, onOpenFilters }) {
  const { nameFilter, setNameFilter, statusFilter, setStatusFilter, busFilter, setBusFilter, activityPreset, setActivityPreset } =
    rosterControls;

  const allBuses = React.useMemo(
    () =>
      Array.from(
        new Set(
          pairs.flatMap((pair) => pair.people.map((person) => person.bus)).filter((bus) => bus && bus !== 'None')
        )
      ).sort(),
    [pairs]
  );

  return (
    <Stack spacing={1.5}>
      <RosterToolbar
        activityPreset={activityPreset}
        onActivityPresetChange={setActivityPreset}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        nameFilter={nameFilter}
        onNameFilterChange={setNameFilter}
        busFilter={busFilter}
        onBusFilterChange={setBusFilter}
        busOptions={allBuses}
        onOpenFilters={onOpenFilters}
        activeSecondaryFilterCount={0}
      />
      <RosterResultStrip
        filteredCount={0}
        onClear={onResetRosterFilters}
        noGuardianOnly={rosterControls.noGuardianOnly}
        onNoGuardianToggle={() => rosterControls.setNoGuardianOnly((current) => !current)}
        busFilter={busFilter}
        onBusFilterClear={() => setBusFilter('all')}
        crewFilter={rosterControls.crewFilter}
        onCrewFilterClear={() => rosterControls.setCrewFilter('all')}
        assignedCallerFilter={rosterControls.assignedCallerFilter}
        onCallerFilterClear={() => rosterControls.setAssignedCallerFilter('all')}
      />
    </Stack>
  );
}