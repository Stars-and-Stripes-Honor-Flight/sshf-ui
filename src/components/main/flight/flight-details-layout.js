'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { FlightDetailsGrid } from '@/components/main/flight/flight-details-grid';
import { FlightDetailsSummary } from '@/components/main/flight/flight-details-summary';
import { FlightStatsSection } from '@/components/main/flight/flight-stats-section';
import { FlightStopsCard } from '@/components/main/flight/flight-stops-card';
import { RosterFiltersDialog } from '@/components/main/flight/roster-filters-dialog';
import {
  filterPairs,
  getTrainingTypeOptions,
  getUniqueAssignedCallers,
  sortPairs,
} from '@/components/main/flight/roster-helpers';
import { RosterResultStrip } from '@/components/main/flight/roster-result-strip';
import { RosterToolbar } from '@/components/main/flight/roster-toolbar';

const SECTION_ROSTER = 'roster';
const SECTION_ASSIGNMENTS = 'assignments';

const TAB_ID_ROSTER = 'flight-details-tab-roster';
const TAB_ID_ASSIGNMENTS = 'flight-details-tab-assignments';
const PANEL_ID_ROSTER = 'flight-details-panel-roster';
const PANEL_ID_ASSIGNMENTS = 'flight-details-panel-assignments';

const HIDDEN_PANEL_STACK_SX = {
  pt: 2,
  '&[hidden]': { display: 'none' },
};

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
  onStopsSaved,
  onStopsDirtyChange,
  onOpenAddAssignment,
  onPreviewBusMismatchFixes,
  rosterControls,
  onResetRosterFilters,
  onUpdatePerson,
  onPairingComplete,
  onRosterSheetDirtyChange,
  detailsLoading,
}) {
  const [section, setSection] = React.useState(SECTION_ROSTER);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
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
    activityPreset,
    setActivityPreset,
    showPlaneFilter,
    effectivePlaneFilter,
  } = rosterControls;

  const allBuses = React.useMemo(
    () =>
      Array.from(
        new Set(pairs.flatMap((pair) => pair.people.map((person) => person.bus)).filter((bus) => bus && bus !== 'None'))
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

  const sortedPairs = React.useMemo(() => sortPairs(filteredPairs, 'name'), [filteredPairs]);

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
        filtersOpen={filtersOpen}
        onOpenFilters={() => setFiltersOpen(true)}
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
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        flex: { md: '1 1 auto' },
        minHeight: { md: 0 },
        minWidth: 0,
      }}
    >
      <Box sx={{ flexShrink: 0 }}>
        <FlightDetailsSummary pairs={pairs} onSelectAssignmentsTab={() => setSection(SECTION_ASSIGNMENTS)} />
      </Box>

      {canManageFlights && flightDocument ? (
        <Box sx={{ flexShrink: 0 }}>
          <FlightStopsCard
            flight={flightDocument}
            disabled={isCompleted}
            onSaved={onStopsSaved}
            onDirtyChange={onStopsDirtyChange}
          />
        </Box>
      ) : null}

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flex: { xs: '0 0 auto', md: '1 1 auto' },
          minHeight: { md: 0 },
          overflow: { md: 'visible' },
        }}
      >
        <Tabs
          value={section}
          onChange={(_event, value) => setSection(value)}
          aria-label="Flight details sections"
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}
        >
          <Tab id={TAB_ID_ROSTER} aria-controls={PANEL_ID_ROSTER} label="Roster" value={SECTION_ROSTER} />
          <Tab
            id={TAB_ID_ASSIGNMENTS}
            aria-controls={PANEL_ID_ASSIGNMENTS}
            label="Assignments & Bus Check"
            value={SECTION_ASSIGNMENTS}
          />
        </Tabs>

        <Box
          id={PANEL_ID_ROSTER}
          role="tabpanel"
          aria-labelledby={TAB_ID_ROSTER}
          {...(section !== SECTION_ROSTER ? { inert: '' } : {})}
          sx={{
            flex: section === SECTION_ROSTER ? 1 : '0 0 auto',
            minHeight: section === SECTION_ROSTER ? 0 : 'auto',
            display: section === SECTION_ROSTER ? 'flex' : 'block',
            flexDirection: 'column',
            overflow: { xs: 'hidden', md: 'visible' },
          }}
        >
          <Stack
            spacing={2}
            sx={{
              ...HIDDEN_PANEL_STACK_SX,
              flex: 1,
              minHeight: 0,
              overflow: { xs: 'hidden', md: 'visible' },
            }}
            hidden={section !== SECTION_ROSTER}
          >
            <Typography variant="h6" sx={{ fontWeight: 600, flexShrink: 0 }}>
              Participants ({pairs.length})
            </Typography>
            <Box sx={{ flexShrink: 0 }}>{rosterToolbar}</Box>
            {detailsLoading ? (
              <Stack spacing={1} aria-label="Loading roster" aria-busy="true">
                <Skeleton variant="rounded" height={44} />
                <Skeleton variant="rounded" height={200} />
              </Stack>
            ) : (
              <Box
                sx={{
                  flex: { xs: 1, md: '1 1 240px' },
                  minHeight: { md: 240 },
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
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
                  onRosterSheetDirtyChange={onRosterSheetDirtyChange}
                />
              </Box>
            )}
          </Stack>
        </Box>

        <Box
          id={PANEL_ID_ASSIGNMENTS}
          role="tabpanel"
          aria-labelledby={TAB_ID_ASSIGNMENTS}
          {...(!assignmentsActive ? { inert: '' } : {})}
          sx={{
            flex: assignmentsActive ? 1 : '0 0 auto',
            minHeight: assignmentsActive ? 0 : 'auto',
            overflow: assignmentsActive ? 'auto' : 'hidden',
          }}
        >
          <Stack spacing={2} sx={HIDDEN_PANEL_STACK_SX} hidden={!assignmentsActive}>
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
                              disabled={isCompleted}
                              onClick={onOpenAddAssignment}
                              sx={{ minHeight: { xs: 44, md: 36 } }}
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
      </Box>

      <RosterFiltersDialog
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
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
      />
    </Box>
  );
}
