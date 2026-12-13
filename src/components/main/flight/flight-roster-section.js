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
import { RosterFiltersPanel } from '@/components/main/flight/roster-filters-panel';
import { RosterResultStrip } from '@/components/main/flight/roster-result-strip';
import { RosterToolbar } from '@/components/main/flight/roster-toolbar';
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
  flightHasBothPlanes,
} from '@/components/main/flight/roster-helpers';

const ROSTER_STICKY_Z_INDEX = 6;

export function FlightRosterSection({
  pairs,
  flightId,
  flightName,
  canWriteRecords,
  isCompleted,
  detailsLoading = false,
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
  onResetSecondaryRosterFilters,
  onUpdatePerson,
  onPairingComplete,
  onRosterSheetDirtyChange,
}) {
  const theme = useTheme();
  const isDesktopRoster = useMediaQuery(theme.breakpoints.up('md'));
  const stickyChromeRef = React.useRef(null);
  const [rosterToolbarHeight, setRosterToolbarHeight] = React.useState(0);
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

  const secondaryFilterCount = countSecondaryRosterFilters({
    crewFilter,
    assignedCallerFilter,
    planeFilter,
    showPlaneFilter,
    statusFilter,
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
  });

  React.useLayoutEffect(() => {
    if (!isDesktopRoster) {
      setRosterToolbarHeight((previous) => (previous === 0 ? previous : 0));
      return undefined;
    }

    const el = stickyChromeRef.current;
    if (!el) {
      return undefined;
    }

    const update = () => {
      const height = Math.round(el.getBoundingClientRect().height);
      setRosterToolbarHeight((previous) => (previous === height ? previous : height));
    };

    update();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [
    isDesktopRoster,
    detailsLoading,
    pairs.length,
    filtersOpen,
    activityPreset,
    filteredPairs.length,
    hasActiveFilters,
  ]);

  const handleOpenFilters = React.useCallback((event) => {
    setFiltersAnchorEl(event.currentTarget);
    filtersButtonRef.current = event.currentTarget;
    setFiltersOpen(true);
  }, []);

  const handleCloseFilters = React.useCallback(() => {
    setFiltersOpen(false);
  }, []);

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
  };

  return (
    <Card
      data-roster-section-card="true"
      sx={{
        // MUI Card defaults to overflow:hidden, which makes position:sticky on the
        // toolbar stick to the Card instead of the viewport and cover the grid header.
        overflow: { xs: 'hidden', md: 'visible' },
      }}
    >
      <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
        <Stack spacing={0}>
          <Box
            ref={stickyChromeRef}
            data-roster-sticky-chrome="true"
            sx={{
              position: 'relative',
              zIndex: 0,
              px: 2,
              pt: { xs: 2, md: 0 },
              pb: 1,
              borderBottom: 1,
              borderColor: 'divider',
              ...(isDesktopRoster && {
                position: 'sticky',
                top: 'var(--MainNav-height)',
                zIndex: ROSTER_STICKY_Z_INDEX,
                bgcolor: 'background.paper',
              }),
            }}
          >
            <RosterToolbar
              activityPreset={activityPreset}
              onActivityPresetChange={setActivityPreset}
              statusFilter={statusFilter}
              onStatusFilterChange={handleStatusFilterChange}
              issuesCount={issuesCount}
              allCount={allCount}
              nameFilter={nameFilter}
              onNameFilterChange={setNameFilter}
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

            <RosterViewContextBar
              activityPreset={activityPreset}
              trainingTypeFilter={trainingTypeFilter}
              onTrainingTypeFilterChange={setTrainingTypeFilter}
              trainingTypeOptions={trainingTypeOptions}
              trainingGuardiansFocus={trainingGuardiansFocus}
              onTrainingGuardiansFocusChange={setTrainingGuardiansFocus}
              missingMailOnly={missingMailOnly}
              onMissingMailOnlyChange={setMissingMailOnly}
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
              crewFilter={crewFilter}
              assignedCallerFilter={assignedCallerFilter}
              {...chipClearHandlers}
            />
          </Box>

          <Box sx={{ px: 2, pt: 1, pb: 2 }}>
            {detailsLoading ? null : (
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
                onRosterSheetDirtyChange={onRosterSheetDirtyChange}
                rosterToolbarHeight={isDesktopRoster ? rosterToolbarHeight : 0}
              />
            )}
          </Box>
        </Stack>

        <RosterFiltersPanel
          open={filtersOpen}
          anchorEl={filtersAnchorEl}
          onClose={handleCloseFilters}
          filtersButtonRef={filtersButtonRef}
          filteredCount={filteredPairs.length}
          activeSecondaryFilterCount={secondaryFilterCount}
          onResetSecondary={onResetSecondaryRosterFilters}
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
        />
      </CardContent>
    </Card>
  );
}
