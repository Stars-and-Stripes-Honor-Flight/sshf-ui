'use client';

import * as React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { config } from '@/config';
import { paths } from '@/paths';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { toast } from '@/components/core/toaster';
import { toastCompleteFlightResult } from '@/lib/flight-status-bulk-toast';
import {
  ACTIVITY_PRESETS,
  loadSavedPreset,
  savePreset,
} from '@/components/main/flight/column-configs';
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
import { FlightStopsStatsPanel } from '@/components/main/flight/flight-stops-stats-panel';
import { buildPersonUpdatePayload } from '@/components/main/flight/person-update';
import { patchGuardianInFlightPairs } from '@/components/main/flight/training-check-in-helpers';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';
import { ErrorState } from '@/components/core/error-state';
import {
  loadFlightRosterControls,
  saveFlightRosterControls,
  resetFlightRosterControls,
  DEFAULT_ROSTER_CONTROLS,
} from '@/components/main/flight/flight-roster-controls-storage';
import {
  beginRosterControlsHydrate,
  createInitialRosterPersistCoordinatorState,
  evaluateRosterControlsPersist,
} from '@/components/main/flight/roster-controls-persist-coordinator';

function FlightDetailsPage() {
  const { can } = usePermissions();
  const canWriteRecords = can(PERMISSIONS.RECORDS_WRITE);
  const canManageFlights = can(PERMISSIONS.FLIGHTS_MANAGE);
  const canExport = can(PERMISSIONS.EXPORTS_READ);
  const searchParams = useSearchParams();
  const router = useRouter();
  const flightId = searchParams.get('id');
  
  const [flightData, setFlightData] = React.useState(null);
  const [flightDocument, setFlightDocument] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [retryKey, setRetryKey] = React.useState(0);
  const [backLinkText, setBackLinkText] = React.useState('Back to Flights');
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
  
  // Filter states
  const [nameFilter, setNameFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all'); // all, ok, issues, nofly
  const [busFilter, setBusFilter] = React.useState('all');
  const [crewFilter, setCrewFilter] = React.useState('all');
  const [planeFilter, setPlaneFilter] = React.useState('all');
  const [assignedCallerFilter, setAssignedCallerFilter] = React.useState('all');
  const [noGuardianOnly, setNoGuardianOnly] = React.useState(false);
  const [trainingTypeFilter, setTrainingTypeFilter] = React.useState([]);
  const [trainingGuardiansFocus, setTrainingGuardiansFocus] = React.useState(true);
  const [missingMailOnly, setMissingMailOnly] = React.useState(false);
  const [mailCallVeteransFocus, setMailCallVeteransFocus] = React.useState(true);
  const [sortBy, setSortBy] = React.useState('name'); // name, guardianName, bus, assignment, group, medExprnc, status, seat
  const [activityPreset, setActivityPreset] = React.useState(ACTIVITY_PRESETS.OPS);
  const [assignmentData, setAssignmentData] = React.useState(null);
  const [showAddAssignmentDialog, setShowAddAssignmentDialog] = React.useState(false);
  const [assignmentCount, setAssignmentCount] = React.useState('1');
  const [addingAssignments, setAddingAssignments] = React.useState(false);
  const rosterPersistCoordinatorRef = React.useRef(createInitialRosterPersistCoordinatorState());
  const activityPresetPersistRef = React.useRef(createInitialRosterPersistCoordinatorState());
  
  const [showCompleteFlightDialog, setShowCompleteFlightDialog] = React.useState(false);
  const [completingFlight, setCompletingFlight] = React.useState(false);

  // Bus mismatch auto-fix states
  const [showBusMismatchDialog, setShowBusMismatchDialog] = React.useState(false);
  const [busMismatchFixes, setBusMismatchFixes] = React.useState([]);
  const [fixingBusMismatches, setFixingBusMismatches] = React.useState(false);
  const [detailsSection, setDetailsSection] = React.useState(FLIGHT_DETAILS_SECTIONS.ROSTER);
  
  // Redirect to search-flights if no ID is provided
  React.useEffect(() => {
    if (!flightId) {
      router.push(paths.main.search.flights);
    }
  }, [flightId, router]);

  React.useEffect(() => {
    let ignore = false;

    const fetchFlightData = async () => {
      try {
        setLoading(true);
        const [detailsData, assignmentData, flightRecord] = await Promise.all([
          api.getFlightDetails(flightId),
          api.getFlightAssignments(flightId),
          api.getFlight(flightId),
        ]);
        if (ignore) {
          return;
        }
        setError(null);
        setFlightData(detailsData);
        setAssignmentData(assignmentData);
        setFlightDocument(flightRecord);
      } catch (err) {
        if (ignore) {
          return;
        }
        console.error('Failed to fetch flight data:', err);
        setError({
          status: err.status,
          message: err.status === 404
            ? 'This flight is not in the system.'
            : 'Something went wrong while loading this flight.',
        });
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    if (flightId) {
      fetchFlightData();
    }

    return () => {
      ignore = true;
    };
  }, [flightId, retryKey]);

  const handleAddAssignments = async () => {
    const count = parseInt(assignmentCount, 10);
    if (!count || count < 1 || count > 100) {
      toast.error('Please enter a valid number between 1 and 100');
      return;
    }

    try {
      setAddingAssignments(true);
      await api.addVeteransToFlight(flightId, count);
      // Refresh assignment and flight data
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
    // Calculate all bus mismatch fixes
    const fixes = (flightData?.pairs || [])
      .filter(pair => pair.busMismatch)
      .map(pair => {
        const veteran = pair.people.find(p => p.type === 'Veteran');
        const guardian = pair.people.find(p => p.type === 'Guardian');
        
        // Fix strategy: assign guardian's bus to veteran (or vice versa if veteran's bus is "None")
        const newBus = veteran?.bus === 'None' ? guardian?.bus : veteran?.bus;
        
        return {
          pairId: pair.pairId,
          veteranId: veteran?.id,
          guardianId: guardian?.id,
          veteranName: veteran ? `${veteran.name_first} ${veteran.name_last}` : 'Unknown',
          guardianName: guardian ? `${guardian.name_first} ${guardian.name_last}` : 'Unknown',
          currentVeteranBus: veteran?.bus || 'N/A',
          currentGuardianBus: guardian?.bus || 'N/A',
          newBus: newBus || 'None',
        };
      });
    
    setBusMismatchFixes(fixes);
    setShowBusMismatchDialog(true);
  };

  const handleApplyBusMismatchFixes = async () => {
    if (busMismatchFixes.length === 0) return;

    try {
      setFixingBusMismatches(true);

      for (const fix of busMismatchFixes) {
        if (fix.veteranId && fix.currentVeteranBus !== fix.newBus) {
          await handleUpdatePerson(fix.veteranId, 'Veteran', { flight: { bus: fix.newBus } });
        }
        if (fix.guardianId && fix.currentGuardianBus !== fix.newBus) {
          await handleUpdatePerson(fix.guardianId, 'Guardian', { flight: { bus: fix.newBus } });
        }
      }

      // Refresh flight roster from the API after every bus edit has landed
      const [detailsData, newAssignmentData] = await Promise.all([
        api.getFlightDetails(flightId),
        api.getFlightAssignments(flightId),
      ]);
      setFlightData(detailsData);
      setAssignmentData(newAssignmentData);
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
    // Load the saved column layout, then skip the first persist so the default
    // Ops value is not written over localStorage. Strict mode runs this effect
    // twice; the coordinator keeps both passes from saving until state updates.
    activityPresetPersistRef.current = beginRosterControlsHydrate(
      activityPresetPersistRef.current
    );
    setActivityPreset(loadSavedPreset());
  }, []);

  React.useEffect(() => {
    const evaluation = evaluateRosterControlsPersist(
      activityPresetPersistRef.current,
      'activity-preset'
    );
    activityPresetPersistRef.current = evaluation.state;
    if (!evaluation.shouldPersist) {
      return;
    }
    savePreset(activityPreset);
  }, [activityPreset]);

  // Hydrate roster filters/sort from localStorage when flight is known
  React.useEffect(() => {
    if (!flightId) {
      return;
    }

    rosterPersistCoordinatorRef.current = beginRosterControlsHydrate(
      rosterPersistCoordinatorRef.current
    );

    const savedControls = loadFlightRosterControls(flightId);
    setNameFilter(savedControls.nameFilter);
    setStatusFilter(savedControls.statusFilter);
    setBusFilter(savedControls.busFilter);
    setCrewFilter(savedControls.crewFilter);
    setPlaneFilter(savedControls.planeFilter);
    setAssignedCallerFilter(savedControls.assignedCallerFilter);
    setNoGuardianOnly(savedControls.noGuardianOnly);
    setTrainingTypeFilter(savedControls.trainingTypeFilter);
    setTrainingGuardiansFocus(savedControls.trainingGuardiansFocus);
    setMissingMailOnly(savedControls.missingMailOnly);
    setMailCallVeteransFocus(savedControls.mailCallVeteransFocus);
    setSortBy(savedControls.sortBy);
  }, [flightId]);

  const persistRosterControls = React.useCallback(
    (nameValue) => {
      if (!flightId) {
        return;
      }

      const evaluation = evaluateRosterControlsPersist(
        rosterPersistCoordinatorRef.current,
        flightId
      );
      rosterPersistCoordinatorRef.current = evaluation.state;

      if (!evaluation.shouldPersist) {
        return;
      }

      saveFlightRosterControls(flightId, {
        nameFilter: nameValue,
        statusFilter,
        busFilter,
        crewFilter,
        planeFilter,
        assignedCallerFilter,
        sortBy,
        noGuardianOnly,
        trainingTypeFilter,
        trainingGuardiansFocus,
        missingMailOnly,
        mailCallVeteransFocus,
      });
    },
    [flightId, statusFilter, busFilter, crewFilter, planeFilter, assignedCallerFilter, sortBy, noGuardianOnly, trainingTypeFilter, trainingGuardiansFocus, missingMailOnly, mailCallVeteransFocus]
  );

  // Persist roster controls when values change. The coordinator skips the first persist
  // pass after hydrate so pending setState does not overwrite saved localStorage.
  React.useEffect(() => {
    persistRosterControls(nameFilter);
  }, [flightId, statusFilter, busFilter, crewFilter, planeFilter, assignedCallerFilter, sortBy, noGuardianOnly, trainingTypeFilter, trainingGuardiansFocus, missingMailOnly, mailCallVeteransFocus, persistRosterControls]);

  // Debounce name filter persistence while typing
  React.useEffect(() => {
    if (!flightId) {
      return;
    }

    const timer = setTimeout(() => {
      persistRosterControls(nameFilter);
    }, 250);

    return () => clearTimeout(timer);
  }, [nameFilter, flightId, persistRosterControls]);

  const handleResetRosterFilters = React.useCallback(() => {
    if (!flightId) {
      return;
    }

    const defaults = resetFlightRosterControls(flightId);
    setNameFilter(defaults.nameFilter);
    setStatusFilter(defaults.statusFilter);
    setBusFilter(defaults.busFilter);
    setCrewFilter(defaults.crewFilter);
    setPlaneFilter(defaults.planeFilter);
    setAssignedCallerFilter(defaults.assignedCallerFilter);
    setNoGuardianOnly(defaults.noGuardianOnly);
    setTrainingTypeFilter(defaults.trainingTypeFilter);
    setTrainingGuardiansFocus(defaults.trainingGuardiansFocus);
    setMissingMailOnly(defaults.missingMailOnly);
    setMailCallVeteransFocus(defaults.mailCallVeteransFocus);
    setSortBy(defaults.sortBy);
    rosterPersistCoordinatorRef.current = {
      skipNextPersist: false,
      hydratedFlightId: flightId,
    };
  }, [flightId]);

  const handleResetSecondaryRosterFilters = React.useCallback(() => {
    setCrewFilter('all');
    setPlaneFilter('all');
    setAssignedCallerFilter('all');
    if (statusFilter !== 'issues') {
      setStatusFilter('all');
    }
  }, [statusFilter]);

  const handleGuardianTrainingCheckIn = React.useCallback(
    async (guardianId, updates, detailPatch) => {
      try {
        const fullPerson = await api.getGuardian(guardianId);
        const payload = buildPersonUpdatePayload(fullPerson, updates, 'Guardian');
        await api.updateGuardian(guardianId, payload);
        setFlightData((previous) =>
          previous
            ? {
                ...previous,
                pairs: patchGuardianInFlightPairs(previous.pairs, guardianId, detailPatch),
              }
            : previous
        );
      } catch (error) {
        console.error('Failed to check in guardian:', error);
        toast.error('Failed to save check-in');
        throw error;
      }
    },
    []
  );

  const handleUpdatePerson = React.useCallback(async (personId, personType, updates) => {
    try {
      // Handle seat updates using dedicated endpoints
      if (updates.flight?.seat !== undefined) {
        if (personType === 'Veteran') {
          await api.updateVeteranSeat(personId, updates.flight.seat);
        } else if (personType === 'Guardian') {
          await api.updateGuardianSeat(personId, updates.flight.seat);
        }
      } else if (updates.apparel_shirt_size !== undefined) {
        if (personType === 'Veteran') {
          await api.updateVeteranApparelShirtSize(personId, updates.apparel_shirt_size);
        } else if (personType === 'Guardian') {
          await api.updateGuardianApparelShirtSize(personId, updates.apparel_shirt_size);
        }
      } else if (updates.apparel_jacket_size !== undefined) {
        if (personType === 'Veteran') {
          await api.updateVeteranApparelJacketSize(personId, updates.apparel_jacket_size);
        } else if (personType === 'Guardian') {
          await api.updateGuardianApparelJacketSize(personId, updates.apparel_jacket_size);
        }
      } else if (updates.apparel_notes !== undefined) {
        if (personType === 'Veteran') {
          await api.updateVeteranApparelNotes(personId, updates.apparel_notes);
        } else if (personType === 'Guardian') {
          await api.updateGuardianApparelNotes(personId, updates.apparel_notes);
        }
      } else if (updates.flight_waiver !== undefined) {
        if (personType === 'Guardian') {
          await api.updateGuardianWaiver(personId, updates.flight_waiver);
        }
      } else if (updates.flight_training_see_doc !== undefined) {
        if (personType === 'Guardian') {
          await api.updateGuardianTrainingSeeDoc(personId, updates.flight_training_see_doc);
        }
      } else if (updates.mail_call_received !== undefined) {
        if (personType === 'Veteran') {
          await api.updateVeteranMailCallReceived(personId, updates.mail_call_received);
        }
      } else if (updates.mail_call_adopt !== undefined) {
        if (personType === 'Veteran') {
          await api.updateVeteranMailCallAdopt(personId, updates.mail_call_adopt);
        }
      } else if (updates.mail_call_notes !== undefined) {
        if (personType === 'Veteran') {
          await api.updateVeteranMailCallNotes(personId, updates.mail_call_notes);
        }
      } else {
        // Handle other updates (bus, call.assigned_to, etc.) by fetching full person and merging
        let fullPerson;
        if (personType === 'Veteran') {
          fullPerson = await api.getVeteran(personId);
        } else if (personType === 'Guardian') {
          fullPerson = await api.getGuardian(personId);
        }

        const payload = buildPersonUpdatePayload(fullPerson, updates, personType);

        if (personType === 'Veteran') {
          await api.updateVeteran(personId, payload);
        } else if (personType === 'Guardian') {
          await api.updateGuardian(personId, payload);
        }
      }
      // Refresh data after update
      const [detailsData, newAssignmentData] = await Promise.all([
        api.getFlightDetails(flightId),
        api.getFlightAssignments(flightId),
      ]);
      setFlightData(detailsData);
      setAssignmentData(newAssignmentData);
    } catch (error) {
      console.error('Failed to update person:', error);
      throw error;
    }
  }, [flightId]);

  const handlePairingComplete = React.useCallback(async () => {
    try {
      const [detailsData, newAssignmentData] = await Promise.all([
        api.getFlightDetails(flightId),
        api.getFlightAssignments(flightId),
      ]);
      setFlightData(detailsData);
      setAssignmentData(newAssignmentData);
    } catch (error) {
      console.error('Failed to refresh flight data:', error);
      toast.error('Failed to refresh flight data');
    }
  }, [flightId]);

  const refetchFlightData = React.useCallback(async () => {
    const [detailsData, newAssignmentData, flightRecord] = await Promise.all([
      api.getFlightDetails(flightId),
      api.getFlightAssignments(flightId),
      api.getFlight(flightId),
    ]);
    setFlightData(detailsData);
    setAssignmentData(newAssignmentData);
    setFlightDocument(flightRecord);
  }, [flightId]);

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

  // If no flightId, don't render anything (will redirect)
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
          // Match roster sticky unit maxHeight bottom margin (16px); default --Content-paddingY is 64px on lg+.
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
          
          {error && (
            <ErrorState
              title={error.status === 404 ? 'Flight not found' : "Couldn't load this flight"}
              message={error.message}
              actionLabel="Retry"
              onAction={error.status === 403 || error.status === 404 ? undefined : () => setRetryKey((key) => key + 1)}
              actionDisabled={loading}
              secondaryActionLabel="Back to Flights"
              onSecondaryAction={() => router.push(paths.main.search.flights)}
            />
          )}
          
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
                  <FlightRosterSection
                    pairs={pairs}
                    flightId={flightId}
                    flightName={flight.name}
                    canWriteRecords={canWriteRecords}
                    isCompleted={isCompleted}
                    nameFilter={nameFilter}
                    setNameFilter={setNameFilter}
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
                    sortBy={sortBy}
                    setSortBy={setSortBy}
                    activityPreset={activityPreset}
                    setActivityPreset={setActivityPreset}
                    onResetRosterFilters={handleResetRosterFilters}
                    onResetSecondaryRosterFilters={handleResetSecondaryRosterFilters}
                    detailsLoading={false}
                    onUpdatePerson={handleUpdatePerson}
                    onGuardianTrainingCheckIn={handleGuardianTrainingCheckIn}
                    flightDate={flight?.flight_date}
                    onPairingComplete={handlePairingComplete}
                    onRosterSheetDirtyChange={setRosterSheetDirty}
                  />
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

              <Dialog
                open={showCompleteFlightDialog}
                onClose={() => !completingFlight && setShowCompleteFlightDialog(false)}
              >
                <DialogTitle>Complete Flight</DialogTitle>
                <DialogContent>
                  <Typography variant="body2" sx={{ pt: 1 }}>
                    Mark <strong>{formatFlightNameForDisplay(flight.name)}</strong> as completed?
                    All people with Active status on this flight will become Flown, and the flight
                    will be marked completed.
                  </Typography>
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => setShowCompleteFlightDialog(false)} disabled={completingFlight}>
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    onClick={handleConfirmCompleteFlight}
                    disabled={completingFlight}
                  >
                    {completingFlight ? 'Completing…' : 'Complete Flight'}
                  </Button>
                </DialogActions>
              </Dialog>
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
