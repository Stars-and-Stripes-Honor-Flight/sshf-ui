'use client';

import * as React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';

import { config } from '@/config';
import { paths } from '@/paths';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { toast } from '@/components/core/toaster';
import { toastCompleteFlightResult } from '@/lib/flight-status-bulk-toast';
import { loadSavedPreset } from '@/components/main/flight/column-configs';
import { FlightAssignmentsPanel } from '@/components/main/flight/flight-assignments-panel';
import {
  FLIGHT_DETAILS_SECTIONS,
  FlightDetailsLayout,
} from '@/components/main/flight/flight-details-layout';
import { FlightDetailsHeader } from '@/components/main/flight/flight-details-header';
import {
  buildCompleteFlightHelp,
  formatFlightSubtitle,
} from '@/components/main/flight/flight-details-meta';
import {
  countFlightSummaryMetrics,
  FlightDetailsSummary,
} from '@/components/main/flight/flight-details-summary';
import { FlightStickyHeader } from '@/components/main/flight/flight-sticky-header';
import { FlightRosterSection } from '@/components/main/flight/flight-roster-section';
import { runRosterWrites } from '@/components/main/flight/roster-writes';
import { FlightStopsStatsPanel } from '@/components/main/flight/flight-stops-stats-panel';
import { buildBusMismatchFixes, busMismatchWrites } from '@/components/main/flight/bus-mismatch-fixes';
import { useFlightDetailsData } from '@/components/main/flight/use-flight-details-data';
import { useFlightRosterMutations } from '@/components/main/flight/use-flight-roster-mutations';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { AccessDenied } from '@/components/core/access-denied';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';
import { ErrorState } from '@/components/core/error-state';
import { SectionErrorBoundary } from '@/components/core/section-error-boundary';
import {
  buildRosterUrlUpdatesFromSaved,
  persistRosterUrlValuesToStorage,
  rosterSavedControlsDifferFromDefaults,
  rosterUrlHasControlParams,
} from '@/components/main/flight/roster-grid-controls';
import {
  beginRosterControlsHydrate,
  createInitialRosterPersistCoordinatorState,
  evaluateRosterControlsPersist,
} from '@/components/main/flight/roster-controls-persist-coordinator';
import { CompleteFlightDialog } from '@/components/main/flight/complete-flight-dialog';
import { useFlightDetailsRosterControls } from '@/components/main/flight/use-flight-details-roster-controls';
import { useAppHeaderHeight } from '@/hooks/use-app-header-height';

function FlightDetailsPage() {
  const { can } = usePermissions();
  const canWriteRecords = can(PERMISSIONS.RECORDS_WRITE);
  const canManageFlights = can(PERMISSIONS.FLIGHTS_MANAGE);
  const canExport = can(PERMISSIONS.EXPORTS_READ);
  const searchParams = useSearchParams();
  const router = useRouter();
  const flightId = searchParams.get('id');

  const {
    flightData,
    setFlightData,
    flightDocument,
    setFlightDocument,
    assignmentData,
    setAssignmentData,
    loading,
    error,
    retry,
    refreshRoster,
    refetchFlightData,
  } = useFlightDetailsData(flightId);
  const { handleUpdatePerson, handleGuardianTrainingCheckIn, handlePairingComplete } =
    useFlightRosterMutations({ refreshRoster, setFlightData });

  const [stopsDirty, setStopsDirty] = React.useState(false);
  const [rosterSheetDirty, setRosterSheetDirty] = React.useState(false);

  React.useEffect(() => {
    if (!canManageFlights || !flightDocument) {
      setStopsDirty(false);
    }
  }, [canManageFlights, flightDocument]);

  const baseHandleGoBack = useNavigationBack();
  const {
    unsavedChangesDialogOpen,
    handleDiscardChanges,
    handleCloseDialog,
    entityType: unsavedEntityType,
  } = useUnsavedChanges({
    isDirty: stopsDirty || rosterSheetDirty,
    onNavigate: baseHandleGoBack,
    entityType: rosterSheetDirty ? 'roster entry' : 'flight',
  });

  useAppHeaderHeight();
  const {
    rosterUrlValues,
    setRosterUrlValues,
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
    deferredActivityPreset,
    setActivityPreset,
    handleResetRosterFilters,
    handleResetSecondaryRosterFilters,
  } = useFlightDetailsRosterControls();
  const [showAddAssignmentDialog, setShowAddAssignmentDialog] = React.useState(false);
  const [assignmentCount, setAssignmentCount] = React.useState('1');
  const [addingAssignments, setAddingAssignments] = React.useState(false);
  const rosterStorageMigratedRef = React.useRef(false);
  const rosterPersistCoordinatorRef = React.useRef(createInitialRosterPersistCoordinatorState());
  const [showCompleteFlightDialog, setShowCompleteFlightDialog] = React.useState(false);
  const [completingFlight, setCompletingFlight] = React.useState(false);

  const [showBusMismatchDialog, setShowBusMismatchDialog] = React.useState(false);
  const [busMismatchFixes, setBusMismatchFixes] = React.useState([]);
  const [fixingBusMismatches, setFixingBusMismatches] = React.useState(false);
  const [detailsSection, setDetailsSection] = React.useState(FLIGHT_DETAILS_SECTIONS.ROSTER);

  React.useEffect(() => {
    if (!flightId) {
      router.push(paths.main.search.flights);
    }
  }, [flightId, router]);

  const handleAddAssignments = async (veteranCount) => {
    const count =
      typeof veteranCount === 'number' ? veteranCount : parseInt(assignmentCount, 10);
    if (!count || count < 1 || count > 100) {
      toast.error('Please enter a valid number between 1 and 100');
      return;
    }

    try {
      setAddingAssignments(true);
      await api.addVeteransToFlight(flightId, count);
      const [detailsData, newAssignmentData] = await Promise.all([
        api.getFlightDetails(flightId),
        api.getFlightAssignments(flightId),
      ]);
      setFlightData(detailsData);
      setAssignmentData(newAssignmentData);
      setShowAddAssignmentDialog(false);
      setAssignmentCount('1');
      toast.success('Veterans added successfully');
    } catch (err) {
      console.error('Failed to add veterans:', err);
      toast.error('Failed to add veterans. Please try again later.');
    } finally {
      setAddingAssignments(false);
    }
  };

  const handlePreviewBusMismatchFixes = () => {
    setBusMismatchFixes(buildBusMismatchFixes(flightData?.pairs || []));
    setShowBusMismatchDialog(true);
  };

  const handleApplyBusMismatchFixes = async () => {
    if (busMismatchFixes.length === 0) return;

    try {
      setFixingBusMismatches(true);
      await runRosterWrites(handleUpdatePerson, busMismatchWrites(busMismatchFixes), { refresh: false });
      await refreshRoster();
      setShowBusMismatchDialog(false);
      setBusMismatchFixes([]);
      toast.success('Bus mismatches fixed successfully');
    } catch (err) {
      console.error('Failed to fix bus mismatches:', err);
      toast.error('Failed to apply bus mismatch fixes. Please try again later.');
    } finally {
      setFixingBusMismatches(false);
    }
  };

  React.useEffect(() => {
    document.title = `Flight Details | ${config.site.name}`;
  }, []);

  React.useEffect(() => {
    rosterStorageMigratedRef.current = false;
    rosterPersistCoordinatorRef.current = createInitialRosterPersistCoordinatorState();
  }, [flightId]);

  React.useEffect(() => {
    if (!flightId || rosterStorageMigratedRef.current) {
      return;
    }
    if (rosterUrlHasControlParams(searchParams)) {
      rosterStorageMigratedRef.current = true;
      rosterPersistCoordinatorRef.current = {
        ...rosterPersistCoordinatorRef.current,
        hydratedFlightId: flightId,
        skipNextPersist: false,
      };
      return;
    }
    const savedPreset = loadSavedPreset();
    if (!rosterSavedControlsDifferFromDefaults(flightId, savedPreset)) {
      rosterStorageMigratedRef.current = true;
      rosterPersistCoordinatorRef.current = {
        ...rosterPersistCoordinatorRef.current,
        hydratedFlightId: flightId,
        skipNextPersist: false,
      };
      return;
    }
    rosterPersistCoordinatorRef.current = beginRosterControlsHydrate(rosterPersistCoordinatorRef.current);
    setRosterUrlValues(buildRosterUrlUpdatesFromSaved(flightId, savedPreset));
    rosterStorageMigratedRef.current = true;
  }, [flightId, searchParams, setRosterUrlValues]);

  React.useEffect(() => {
    if (!flightId) {
      return;
    }
    const evaluation = evaluateRosterControlsPersist(rosterPersistCoordinatorRef.current, flightId);
    rosterPersistCoordinatorRef.current = evaluation.state;
    if (!evaluation.shouldPersist) {
      return;
    }
    persistRosterUrlValuesToStorage(flightId, rosterUrlValues);
  }, [flightId, rosterUrlValues]);

  const handleConfirmCompleteFlight = async () => {
    try {
      setCompletingFlight(true);
      const result = await api.completeFlight(flightId);
      if (result.status === 200 || result.status === 207) {
        await refetchFlightData();
        setShowCompleteFlightDialog(false);
        toastCompleteFlightResult(result.status, result.body);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to complete flight.');
    } finally {
      setCompletingFlight(false);
    }
  };

  if (!flightId) {
    return null;
  }

  const flight = flightData?.flight;
  const stats = flightData?.stats;
  const pairs = flightData?.pairs || [];
  const isCompleted =
    flightDocument?.completed === true || flightDocument?.completed === 'true';

  const flightDateForComplete =
    flightDocument?.flight_date ?? flight?.flight_date ?? flightData?.flight?.flight_date;
  const completeFlightDateHelpId = 'complete-flight-date-help';
  const { completeFlightEnabled, completeFlightHelp } = buildCompleteFlightHelp({
    flightDateForComplete,
    stopsDirty,
    completeFlightDateHelpId,
  });

  const flightSubtitle = formatFlightSubtitle({
    flightDate: flight?.flight_date,
    flightDocument,
    stats,
  });

  const busMismatchCount = pairs.filter((pair) => pair.busMismatch).length;
  const rosterMetrics = countFlightSummaryMetrics(pairs);
  const rosterFilled = rosterMetrics.veterans + rosterMetrics.guardians + rosterMetrics.crew;

  return (
    <Box
      component="main"
      sx={{
        flexGrow: 1,
        py: 1
      }}
    >
      <Box
        sx={{
          px: { xs: 3, lg: 4 },
          maxWidth: 'var(--Content-maxWidth)',
          m: 'var(--Content-margin)',
          p: 'var(--Content-padding)',
          pb: { xs: 3, md: 2 },
          width: 'var(--Content-width)',
        }}
      >
        <Stack spacing={4}>

          {loading && (
            <Box display="flex" justifyContent="center" my={4}>
              <CircularProgress />
            </Box>
          )}

          {error?.status === 403 ? (
            <AccessDenied compact />
          ) : error ? (
            <ErrorState
              title={error.status === 404 ? 'Flight not found' : "Couldn't load this flight"}
              message={error.message}
              actionLabel="Retry"
              onAction={error.status === 404 ? undefined : retry}
              actionDisabled={loading}
              secondaryActionLabel="Back to Flights"
              onSecondaryAction={() => router.push(paths.main.search.flights)}
            />
          ) : null}

          {!loading && !error && flight && (
            <>
              <FlightStickyHeader
                flightName={flight.name}
                flightDate={flight.flight_date}
                isCompleted={isCompleted}
                filled={rosterFilled}
                capacity={flight.capacity}
              />
              <FlightDetailsHeader
                flightName={flight.name}
                flightDate={flight.flight_date}
                subtitle={flightSubtitle}
                pairs={pairs}
                flightId={flightId}
                isCompleted={isCompleted}
                canExport={canExport}
                canManageFlights={canManageFlights}
                completeFlightEnabled={completeFlightEnabled}
                completeFlightHelp={completeFlightHelp}
                completeFlightDateHelpId={completeFlightDateHelpId}
                onCompleteFlight={() => setShowCompleteFlightDialog(true)}
              />

              <FlightDetailsSummary
                pairs={pairs}
                capacity={flight.capacity}
                onSelectAssignmentsTab={() => setDetailsSection(FLIGHT_DETAILS_SECTIONS.ASSIGNMENTS)}
              />

              <FlightDetailsLayout
                section={detailsSection}
                onSectionChange={setDetailsSection}
                rosterCount={pairs.length}
                busMismatchCount={busMismatchCount}
                rosterPanel={
                  <SectionErrorBoundary
                    key={flightId}
                    component="section"
                    title="This section couldn’t be displayed"
                    message="Something went wrong while showing the roster. The rest of the page still works."
                    secondaryAction={{ label: 'Back to Flights', href: paths.main.search.flights }}
                    onRetry={refreshRoster}
                  >
                    <FlightRosterSection
                      pairs={pairs}
                      flightId={flightId}
                      flightName={flight.name}
                      canWriteRecords={canWriteRecords}
                      isCompleted={isCompleted}
                      nameFilter={nameFilter}
                      setNameFilter={setNameFilter}
                      setNameFilterInput={setNameFilterInput}
                      statusFilter={statusFilter}
                      setStatusFilter={setStatusFilter}
                      busFilter={busFilter}
                      setBusFilter={setBusFilter}
                      crewFilter={crewFilter}
                      setCrewFilter={setCrewFilter}
                      planeFilter={planeFilter}
                      setPlaneFilter={setPlaneFilter}
                      assignedCallerFilter={assignedCallerFilter}
                      setAssignedCallerFilter={setAssignedCallerFilter}
                      noGuardianOnly={noGuardianOnly}
                      setNoGuardianOnly={setNoGuardianOnly}
                      trainingTypeFilter={trainingTypeFilter}
                      setTrainingTypeFilter={setTrainingTypeFilter}
                      trainingGuardiansFocus={trainingGuardiansFocus}
                      setTrainingGuardiansFocus={setTrainingGuardiansFocus}
                      missingMailOnly={missingMailOnly}
                      setMissingMailOnly={setMissingMailOnly}
                      mailCallVeteransFocus={mailCallVeteransFocus}
                      setMailCallVeteransFocus={setMailCallVeteransFocus}
                      issueTypeFilter={issueTypeFilter}
                      setIssueTypeFilter={setIssueTypeFilter}
                      sortBy={sortBy}
                      setSortBy={setSortBy}
                      activityPreset={activityPreset}
                      deferredActivityPreset={deferredActivityPreset}
                      setActivityPreset={setActivityPreset}
                      onResetRosterFilters={handleResetRosterFilters}
                      onResetSecondaryRosterFilters={handleResetSecondaryRosterFilters}
                      detailsLoading={loading}
                      onUpdatePerson={handleUpdatePerson}
                      onRosterRefresh={refreshRoster}
                      onGuardianTrainingCheckIn={handleGuardianTrainingCheckIn}
                      flightDate={flight?.flight_date}
                      onPairingComplete={handlePairingComplete}
                      onRosterSheetDirtyChange={setRosterSheetDirty}
                    />
                  </SectionErrorBoundary>
                }
                assignmentsPanel={
                  <FlightAssignmentsPanel
                    assignmentData={assignmentData}
                    pairs={pairs}
                    canManageFlights={canManageFlights}
                    canWriteRecords={canWriteRecords}
                    isCompleted={isCompleted}
                    showAddAssignmentDialog={showAddAssignmentDialog}
                    onOpenAddAssignment={() => setShowAddAssignmentDialog(true)}
                    onCloseAddAssignment={() => setShowAddAssignmentDialog(false)}
                    assignmentCount={assignmentCount}
                    onAssignmentCountChange={setAssignmentCount}
                    addingAssignments={addingAssignments}
                    onAddAssignments={handleAddAssignments}
                    showBusMismatchDialog={showBusMismatchDialog}
                    onPreviewBusMismatchFixes={handlePreviewBusMismatchFixes}
                    onCloseBusMismatchDialog={() => setShowBusMismatchDialog(false)}
                    busMismatchFixes={busMismatchFixes}
                    onApplyBusMismatchFixes={handleApplyBusMismatchFixes}
                    fixingBusMismatches={fixingBusMismatches}
                  />
                }
                stopsStatsPanel={
                  <FlightStopsStatsPanel
                    canManageFlights={canManageFlights}
                    flightDocument={flightDocument}
                    isCompleted={isCompleted}
                    onStopsSaved={setFlightDocument}
                    onStopsDirtyChange={setStopsDirty}
                    stats={stats}
                    flightId={flightId}
                  />
                }
              />

              <CompleteFlightDialog
                open={showCompleteFlightDialog}
                flightName={flight.name}
                completing={completingFlight}
                onClose={() => setShowCompleteFlightDialog(false)}
                onConfirm={handleConfirmCompleteFlight}
              />
            </>
          )}
          <UnsavedChangesDialog
            open={unsavedChangesDialogOpen}
            onClose={handleCloseDialog}
            onDiscard={handleDiscardChanges}
            entityType={unsavedEntityType}
          />
        </Stack>
      </Box>
    </Box>
  );
}

export default function Page() {
  return (
    <React.Suspense fallback={<Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}><CircularProgress /></Box>}>
      <FlightDetailsPage />
    </React.Suspense>
  );
}
