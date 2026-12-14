'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { FlightDetailsGrid } from '@/components/main/flight/flight-details-grid';
import {
  TrainingCheckInMode,
  useTrainingSessionFilter,
} from '@/components/main/flight/training-check-in-mode';
import { RosterFiltersPanel } from '@/components/main/flight/roster-filters-panel';
import { RosterResultStrip } from '@/components/main/flight/roster-result-strip';
import { RosterToolbar } from '@/components/main/flight/roster-toolbar';
import { RosterIssueTypeContextBar } from '@/components/main/flight/roster-issue-type-context-bar';
import { RosterViewContextBar } from '@/components/main/flight/roster-view-context-bar';
import {
  countRosterScopePairs,
  countSecondaryRosterFilters,
  rosterHasActiveDisplayFilters,
} from '@/components/main/flight/roster-toolbar-helpers';
import {
  filterPairs,
  sortPairs,
  getUniqueAssignedCallers,
  getTrainingTypeOptions,
  collectFlightIssueTypeOptions,
  flightHasBothPlanes,
} from '@/components/main/flight/roster-helpers';
import { useAppHeaderHeight } from '@/hooks/use-app-header-height';

const ROSTER_STICKY_Z_INDEX = 6;
/** Viewport gap below the sticky roster unit: main `py: 1` (8px) + content `pb: 2` (16px) on md+. */
const ROSTER_STICKY_VIEWPORT_BOTTOM_PX = 24;

export function FlightRosterSection({
  pairs,
  flightId,
  flightName,
  canWriteRecords,
  isCompleted,
  detailsLoading = false,
  nameFilter,
  setNameFilter,
  setNameFilterInput,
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
  mailCallVeteransFocus,
  setMailCallVeteransFocus,
  issueTypeFilter,
  setIssueTypeFilter,
  sortBy,
  setSortBy,
  activityPreset,
  setActivityPreset,
  onResetRosterFilters,
  onResetSecondaryRosterFilters,
  onUpdatePerson,
  onGuardianTrainingCheckIn,
  onPairingComplete,
  onRosterSheetDirtyChange,
  flightDate,
}) {
  const theme = useTheme();
  const isDesktopRoster = useMediaQuery(theme.breakpoints.up('md'));
  const appHeaderHeightPx = useAppHeaderHeight();
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [filtersAnchorEl, setFiltersAnchorEl] = React.useState(null);
  const filtersButtonRef = React.useRef(null);

  const showPlaneFilter = flightHasBothPlanes(pairs);
  const effectivePlaneFilter = showPlaneFilter ? planeFilter : 'all';

  const allBuses = React.useMemo(
    () =>
      Array.from(
        new Set(pairs.flatMap((p) => p.people.map((person) => person.bus)).filter((bus) => bus && bus !== 'None'))
      ).sort(),
    [pairs]
  );

  const callers = React.useMemo(() => getUniqueAssignedCallers(pairs), [pairs]);
  const trainingTypeOptions = React.useMemo(() => getTrainingTypeOptions(pairs), [pairs]);
  const {
    sessionFilter,
    setSessionFilter,
    sessionOptions,
    drawerTrainingTypeOptions,
  } = useTrainingSessionFilter(pairs);
  const issueTypeOptions = React.useMemo(() => collectFlightIssueTypeOptions(pairs), [pairs]);
  const validIssueIds = React.useMemo(() => new Set(issueTypeOptions.map((option) => option.id)), [issueTypeOptions]);
  const effectiveIssueTypeFilter =
    issueTypeFilter && issueTypeFilter !== 'all' && validIssueIds.has(issueTypeFilter)
      ? issueTypeFilter
      : 'all';
  const activeIssueTypeLabel = issueTypeOptions.find((option) => option.id === effectiveIssueTypeFilter)?.label;

  React.useEffect(() => {
    if (detailsLoading) {
      return;
    }
    if (
      issueTypeFilter &&
      issueTypeFilter !== 'all' &&
      !validIssueIds.has(issueTypeFilter)
    ) {
      setIssueTypeFilter('all');
    }
  }, [detailsLoading, issueTypeFilter, validIssueIds, setIssueTypeFilter]);

  const isTrainingCheckIn = activityPreset === ACTIVITY_PRESETS.TRAINING && isDesktopRoster;
  const { issuesCount, allCount } = React.useMemo(() => countRosterScopePairs(pairs), [pairs]);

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
        issueTypeFilter: effectiveIssueTypeFilter,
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
      effectiveIssueTypeFilter,
    ]
  );

  const sortedPairs = React.useMemo(() => sortPairs(filteredPairs, sortBy), [filteredPairs, sortBy]);

  const secondaryFilterCount = countSecondaryRosterFilters({
    crewFilter,
    assignedCallerFilter,
    planeFilter,
    showPlaneFilter,
    statusFilter,
    issueTypeFilter: isDesktopRoster ? 'all' : effectiveIssueTypeFilter,
  });

  const hasActiveFilters = rosterHasActiveDisplayFilters({
    nameFilter,
    statusFilter,
    busFilter,
    secondaryFilterCount,
    noGuardianOnly,
    activityPreset,
    trainingTypeFilter,
    missingMailOnly,
    trainingGuardiansFocus,
    mailCallVeteransFocus,
    issueTypeFilter: effectiveIssueTypeFilter,
  });

  const handleOpenFilters = React.useCallback((event) => {
    setFiltersAnchorEl(event.currentTarget);
    filtersButtonRef.current = event.currentTarget;
    setFiltersOpen(true);
  }, []);

  const handleCloseFilters = React.useCallback(() => {
    setFiltersOpen(false);
  }, []);

  const handleResetSecondaryFilters = React.useCallback(() => {
    onResetSecondaryRosterFilters();
    if (!isDesktopRoster) {
      setIssueTypeFilter('all');
    }
  }, [isDesktopRoster, onResetSecondaryRosterFilters, setIssueTypeFilter]);

  const handleStatusFilterChange = React.useCallback(
    (value) => {
      setStatusFilter(value);
    },
    [setStatusFilter]
  );

  const chipClearHandlers = {
    onBusFilterClear: () => setBusFilter('all'),
    onCrewFilterClear: () => setCrewFilter('all'),
    onCallerFilterClear: () => setAssignedCallerFilter('all'),
    onPlaneFilterClear: () => setPlaneFilter('all'),
    onStatusFilterClear: () => setStatusFilter(statusFilter === 'issues' ? 'issues' : 'all'),
    onNoGuardianClear: () => setNoGuardianOnly(false),
    onTrainingTypeClear: () => setTrainingTypeFilter([]),
    onMissingMailClear: () => setMissingMailOnly(false),
    onGuardiansFocusClear: () => setTrainingGuardiansFocus(true),
    onMailCallVeteransFocusClear: () => setMailCallVeteransFocus(true),
    onIssueTypeClear: () => setIssueTypeFilter('all'),
  };

  const rosterToolbarChrome = (
    <>
      <RosterToolbar
        activityPreset={activityPreset}
        onActivityPresetChange={setActivityPreset}
        statusFilter={statusFilter}
        onStatusFilterChange={handleStatusFilterChange}
        issuesCount={issuesCount}
        allCount={allCount}
        nameFilter={nameFilter}
        onNameFilterChange={setNameFilter}
        onNameFilterInput={setNameFilterInput}
        busFilter={busFilter}
        onBusFilterChange={setBusFilter}
        busOptions={allBuses}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        filtersOpen={filtersOpen}
        onOpenFilters={handleOpenFilters}
        activeSecondaryFilterCount={secondaryFilterCount}
        noGuardianOnly={noGuardianOnly}
        onNoGuardianOnlyChange={setNoGuardianOnly}
      />

      {isDesktopRoster ? (
        <RosterIssueTypeContextBar
          activityPreset={activityPreset}
          issueTypeOptions={issueTypeOptions}
          issueTypeFilter={effectiveIssueTypeFilter}
          onIssueTypeFilterChange={setIssueTypeFilter}
        />
      ) : null}

      <RosterViewContextBar
        activityPreset={activityPreset}
        trainingTypeFilter={trainingTypeFilter}
        onTrainingTypeFilterChange={setTrainingTypeFilter}
        trainingTypeOptions={trainingTypeOptions}
        trainingGuardiansFocus={trainingGuardiansFocus}
        onTrainingGuardiansFocusChange={setTrainingGuardiansFocus}
        missingMailOnly={missingMailOnly}
        onMissingMailOnlyChange={setMissingMailOnly}
        mailCallVeteransFocus={mailCallVeteransFocus}
        onMailCallVeteransFocusChange={setMailCallVeteransFocus}
      />

      <RosterResultStrip
        filteredCount={filteredPairs.length}
        totalCount={pairs.length}
        hasActiveFilters={hasActiveFilters}
        nameFilter={nameFilter}
        onClearAll={onResetRosterFilters}
        busFilter={busFilter}
        statusFilter={statusFilter}
        showPlaneFilter={showPlaneFilter}
        planeFilter={planeFilter}
        noGuardianOnly={noGuardianOnly}
        activityPreset={activityPreset}
        trainingTypeFilter={trainingTypeFilter}
        missingMailOnly={missingMailOnly}
        trainingGuardiansFocus={trainingGuardiansFocus}
        mailCallVeteransFocus={mailCallVeteransFocus}
        issueTypeFilter={effectiveIssueTypeFilter}
        issueTypeLabel={activeIssueTypeLabel}
        showIssueTypeChip={!isDesktopRoster}
        crewFilter={crewFilter}
        assignedCallerFilter={assignedCallerFilter}
        {...chipClearHandlers}
      />
    </>
  );

  const rosterToolbarProps = {
    activityPreset,
    onActivityPresetChange: setActivityPreset,
    statusFilter,
    onStatusFilterChange: handleStatusFilterChange,
    issuesCount,
    allCount,
    nameFilter,
    onNameFilterChange: setNameFilter,
    onNameFilterInput: setNameFilterInput,
    busFilter,
    onBusFilterChange: setBusFilter,
    busOptions: allBuses,
    sortBy,
    onSortByChange: setSortBy,
    filtersOpen,
    onOpenFilters: handleOpenFilters,
    activeSecondaryFilterCount: secondaryFilterCount,
    noGuardianOnly,
    onNoGuardianOnlyChange: setNoGuardianOnly,
  };

  const trainingCheckInPanel =
    detailsLoading || !onGuardianTrainingCheckIn ? null : (
      <TrainingCheckInMode
        pairs={pairs}
        flightId={flightId}
        flightName={flightName}
        flightDate={flightDate}
        readOnly={!canWriteRecords || isCompleted}
        sessionFilter={sessionFilter}
        onSessionFilterChange={setSessionFilter}
        sessionOptions={sessionOptions}
        trainingTypeOptions={drawerTrainingTypeOptions}
        onBatchCheckIn={onGuardianTrainingCheckIn}
        rosterToolbarProps={rosterToolbarProps}
        mainNavHeightPx={appHeaderHeightPx}
      />
    );

  const rosterGrid = detailsLoading ? null : (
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
      veteransFocus={activityPreset === ACTIVITY_PRESETS.MAIL_CALL && mailCallVeteransFocus}
      readOnly={!canWriteRecords || isCompleted}
      onRosterSheetDirtyChange={onRosterSheetDirtyChange}
      desktopScrollInStickyUnit={isDesktopRoster}
      mainNavHeightPx={appHeaderHeightPx}
    />
  );

  return (
    <Card
      data-roster-section-card="true"
      sx={{
        // MUI Card defaults to overflow:hidden, which makes position:sticky on the
        // toolbar stick to the Card instead of the viewport and cover the grid header.
        overflow: { xs: isTrainingCheckIn ? 'visible' : 'hidden', md: 'visible' },
      }}
    >
      <CardContent sx={{ p: 0, borderRadius: 'inherit', '&:last-child': { pb: 0 } }}>
        <Stack spacing={0} sx={{ borderRadius: 'inherit' }}>
          {isTrainingCheckIn ? (
            <Box
              data-roster-sticky-unit="true"
              sx={{
                position: { xs: 'relative', md: 'sticky' },
                top: { md: 'var(--AppHeader-height, 56px)' },
                zIndex: ROSTER_STICKY_Z_INDEX,
                bgcolor: 'background.paper',
                borderRadius: 'inherit',
                overflow: { xs: 'visible', md: 'hidden' },
                display: 'flex',
                flexDirection: 'column',
                flex: { md: '1 1 auto' },
                minHeight: { md: 0 },
                maxHeight: {
                  md: `calc(100dvh - var(--AppHeader-height, 56px) - ${ROSTER_STICKY_VIEWPORT_BOTTOM_PX}px)`,
                },
              }}
            >
              {trainingCheckInPanel}
            </Box>
          ) : isDesktopRoster ? (
            <Box
              data-roster-sticky-unit="true"
              sx={{
                position: 'sticky',
                top: 'var(--AppHeader-height, 56px)',
                zIndex: ROSTER_STICKY_Z_INDEX,
                display: 'flex',
                flexDirection: 'column',
                maxHeight: `calc(100dvh - var(--AppHeader-height, 56px) - ${ROSTER_STICKY_VIEWPORT_BOTTOM_PX}px)`,
                bgcolor: 'background.paper',
                borderRadius: 'inherit',
                overflow: 'hidden',
              }}
            >
              <Box
                data-roster-sticky-chrome="true"
                sx={{
                  flexShrink: 0,
                  px: 2,
                  pt: 0,
                  pb: 1,
                  borderBottom: 1,
                  borderColor: 'divider',
                  borderTopLeftRadius: 'inherit',
                  borderTopRightRadius: 'inherit',
                }}
              >
                {rosterToolbarChrome}
              </Box>
              <Box
                sx={{
                  flex: '1 1 auto',
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  pt: 1,
                }}
              >
                {rosterGrid}
              </Box>
            </Box>
          ) : (
            <>
              <Box
                data-roster-sticky-chrome="true"
                sx={{
                  position: 'relative',
                  zIndex: 0,
                  px: 2,
                  pt: 2,
                  pb: 1,
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                {rosterToolbarChrome}
              </Box>
              <Box sx={{ px: 2, pt: 1, pb: 2 }}>{rosterGrid}</Box>
            </>
          )}
        </Stack>

        <RosterFiltersPanel
          open={filtersOpen}
          anchorEl={filtersAnchorEl}
          onClose={handleCloseFilters}
          filtersButtonRef={filtersButtonRef}
          filteredCount={filteredPairs.length}
          activeSecondaryFilterCount={secondaryFilterCount}
          onResetSecondary={handleResetSecondaryFilters}
          scopeIsIssues={statusFilter === 'issues'}
          statusFilter={statusFilter}
          onStatusFilterChange={handleStatusFilterChange}
          crewFilter={crewFilter}
          onCrewFilterChange={setCrewFilter}
          assignedCallerFilter={assignedCallerFilter}
          onAssignedCallerFilterChange={setAssignedCallerFilter}
          callers={callers}
          showPlaneFilter={showPlaneFilter}
          planeFilter={planeFilter}
          onPlaneFilterChange={setPlaneFilter}
          sortBy={sortBy}
          onSortByChange={setSortBy}
          issueTypeOptions={issueTypeOptions}
          issueTypeFilter={effectiveIssueTypeFilter}
          onIssueTypeFilterChange={setIssueTypeFilter}
        />
      </CardContent>
    </Card>
  );
}
