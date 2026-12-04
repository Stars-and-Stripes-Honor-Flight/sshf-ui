'use client';

import * as React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableContainer from '@mui/material/TableContainer';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Menu from '@mui/material/Menu';
import Tooltip from '@mui/material/Tooltip';
import { ArrowLeft as ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import { CaretDown as CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { CaretUp as CaretUpIcon } from '@phosphor-icons/react/dist/ssr/CaretUp';
import { AirplaneTilt as AirplaneTiltIcon } from '@phosphor-icons/react/dist/ssr/AirplaneTilt';
import { Car as CarIcon } from '@phosphor-icons/react/dist/ssr/Car';
import { Users as UsersIcon } from '@phosphor-icons/react/dist/ssr/Users';
import { Bus as BusIcon } from '@phosphor-icons/react/dist/ssr/Bus';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';
import { Phone as PhoneIcon } from '@phosphor-icons/react/dist/ssr/Phone';
import { DotsThreeVertical as MoreVertIcon } from '@phosphor-icons/react/dist/ssr/DotsThreeVertical';
import { Download as DownloadIcon } from '@phosphor-icons/react/dist/ssr/Download';

import { config } from '@/config';
import { paths } from '@/paths';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { dayjs } from '@/lib/dayjs';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { toast } from '@/components/core/toaster';
import { toastCompleteFlightResult } from '@/lib/flight-status-bulk-toast';
import { FlightExportMenu } from '@/components/main/flight/flight-export-menu';
import { FlightDetailsGrid } from '@/components/main/flight/flight-details-grid';
import { FlightStatsSection } from '@/components/main/flight/flight-stats-section';
import { 
  ACTIVITY_PRESETS, 
  ACTIVITY_PRESET_LABELS, 
  loadSavedPreset, 
  savePreset 
} from '@/components/main/flight/column-configs';
import { 
  filterPairs, 
  sortPairs, 
  getUniqueAssignedCallers, 
  getTrainingTypeOptions,
  pairHasIssues,
  flightHasBothPlanes,
} from '@/components/main/flight/roster-helpers';
import { GuardianListPrintButton } from '@/components/main/flight/guardian-list-print-dialog';
import { FlightPacketPrintButton } from '@/components/main/reports/flight-packet-print-button';
import { FlightStopsCard } from '@/components/main/flight/flight-stops-card';
import { buildPersonUpdatePayload } from '@/components/main/flight/person-update';
import { DetailBreadcrumb } from '@/components/main/shared/detail-breadcrumb';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';
import { ErrorState } from '@/components/core/error-state';
import {
  loadFlightRosterControls,
  saveFlightRosterControls,
  resetFlightRosterControls,
  CREW_POSITION_OPTIONS,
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
    isDirty: stopsDirty,
    onNavigate: baseHandleGoBack,
    entityType: 'flight',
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
      });
    },
    [flightId, statusFilter, busFilter, crewFilter, planeFilter, assignedCallerFilter, sortBy, noGuardianOnly, trainingTypeFilter, trainingGuardiansFocus, missingMailOnly]
  );

  // Persist roster controls when values change. The coordinator skips the first persist
  // pass after hydrate so pending setState does not overwrite saved localStorage.
  React.useEffect(() => {
    persistRosterControls(nameFilter);
  }, [flightId, statusFilter, busFilter, crewFilter, planeFilter, assignedCallerFilter, sortBy, noGuardianOnly, trainingTypeFilter, trainingGuardiansFocus, missingMailOnly, persistRosterControls]);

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
    setSortBy(defaults.sortBy);
    rosterPersistCoordinatorRef.current = {
      skipNextPersist: false,
      hydratedFlightId: flightId,
    };
  }, [flightId]);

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
  const showPlaneFilter = flightHasBothPlanes(pairs);
  const effectivePlaneFilter = showPlaneFilter ? planeFilter : 'all';
  // Same boolean the flight list reads from the flight document.
  const isCompleted =
    flightDocument?.completed === true || flightDocument?.completed === 'true';

  const flightDateForComplete =
    flightDocument?.flight_date ?? flight?.flight_date ?? flightData?.flight?.flight_date;
  const completeFlightDateHelpId = 'complete-flight-date-help';
  let completeFlightEnabled = false;
  let completeFlightDateHelp = '';
  if (flightDateForComplete == null || flightDateForComplete === '') {
    completeFlightDateHelp = 'Flight date is missing, so Complete Flight is not available yet.';
  } else {
    const parsedFlightDate = dayjs(flightDateForComplete);
    if (!parsedFlightDate.isValid()) {
      completeFlightDateHelp = 'Flight date is invalid, so Complete Flight is not available yet.';
    } else {
      const today = dayjs().startOf('day');
      const flightDay = parsedFlightDate.startOf('day');
      completeFlightEnabled = today.isAfter(flightDay);
    }
  }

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
              {/* Flight Header */}
              <div>
                <DetailBreadcrumb
                  segments={[
                    { label: 'Flights', href: paths.main.search.flights },
                    { label: formatFlightNameForDisplay(flight.name) },
                  ]}
                />
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 1, mt: 1 }}>
                  <AirplaneTiltIcon size={32} weight="fill" />
                  <Box sx={{ flex: 1 }}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 0.5 }}>
                      <Typography variant="h4">
                        {formatFlightNameForDisplay(flight.name)}
                      </Typography>
                      <Chip
                        label={isCompleted ? 'Completed' : 'Active'}
                        color={isCompleted ? 'info' : 'success'}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                      {canManageFlights && !isCompleted ? (
                        <>
                          {completeFlightDateHelp ? (
                            <Typography
                              id={completeFlightDateHelpId}
                              variant="caption"
                              sx={{
                                position: 'absolute',
                                width: 1,
                                height: 1,
                                overflow: 'hidden',
                                clip: 'rect(0 0 0 0)',
                              }}
                            >
                              {completeFlightDateHelp}
                            </Typography>
                          ) : null}
                          <Tooltip
                            title={completeFlightDateHelp}
                            disableHoverListener={!completeFlightDateHelp}
                          >
                            <span>
                              <Button
                                variant="outlined"
                                size="small"
                                disabled={!completeFlightEnabled || stopsDirty}
                                aria-describedby={
                                  completeFlightDateHelp ? completeFlightDateHelpId : undefined
                                }
                                onClick={() => setShowCompleteFlightDialog(true)}
                              >
                                Complete Flight
                              </Button>
                            </span>
                          </Tooltip>
                        </>
                      ) : null}
                    </Stack>
                  </Box>
                  {canExport ? (
                    <FlightExportMenu 
                      flightName={flight?.name}
                      stopPropagation={false}
                    />
                  ) : null}
                  {/* Menu removed - now handled by FlightExportMenu component */}
                </Stack>
                <Typography color="text.secondary" variant="body1">
                  Flight on {dayjs(flight.flight_date).format('MMMM DD, YYYY')} • Capacity: {flight.capacity}
                </Typography>
              </div>

              {/* Seats Available Card */}
              {(() => {
                // Count total participants (each pair can have 1 or 2 people)
                const totalParticipants = pairs.reduce((sum, pair) => sum + pair.people.length, 0);
                const seatsAvailable = flight.capacity - totalParticipants;
                const occupancyPercentage = Math.round((totalParticipants / flight.capacity) * 100);
                
                return (
                  <Card>
                    <CardContent>
                      <Stack spacing={2}>
                        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                          <Box>
                            <Typography color="text.secondary" variant="caption" sx={{ display: 'block' }}>
                              Seat Availability
                            </Typography>
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                              {seatsAvailable} / {flight.capacity} seats available
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: 'right' }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {occupancyPercentage}% Full
                            </Typography>
                          </Box>
                        </Stack>
                        <Box
                          sx={{
                            width: '100%',
                            height: 8,
                            borderRadius: 1,
                            backgroundColor: 'var(--mui-palette-background-level1)',
                            overflow: 'hidden',
                          }}
                        >
                          <Box
                            sx={{
                              height: '100%',
                              width: `${occupancyPercentage}%`,
                              backgroundColor: occupancyPercentage < 50 ? 'var(--mui-palette-error-main)' : occupancyPercentage < 85 ? 'var(--mui-palette-warning-main)' : 'var(--mui-palette-success-main)',
                              transition: 'width 0.3s ease',
                            }}
                          />
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>
                );
              })()}

              {canManageFlights && flightDocument ? (
                <FlightStopsCard
                  flight={flightDocument}
                  disabled={isCompleted}
                  onSaved={setFlightDocument}
                  onDirtyChange={setStopsDirty}
                />
              ) : null}

              {/* Assignments Section */}
              {assignmentData && (
                <Card>
                  <CardContent>
                    <Stack spacing={2}>
                      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          Assignments
                        </Typography>
                        {canManageFlights ? (
                          <Tooltip
                            title={isCompleted ? 'Flight is completed' : ''}
                            placement="top"
                          >
                            <span>
                              <Button
                                variant="contained"
                                size="small"
                                disabled={isCompleted}
                                onClick={() => {
                                  if (!isCompleted) {
                                    setShowAddAssignmentDialog(true);
                                  }
                                }}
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
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Confirmed
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {assignmentData.counts.veteransConfirmed} vet + {assignmentData.counts.guardiansConfirmed} guard
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Remaining Capacity
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 600, color: assignmentData.counts.remaining > 0 ? 'var(--mui-palette-success-main)' : 'var(--mui-palette-error-main)' }}>
                            {assignmentData.counts.remaining}
                          </Typography>
                        </Box>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              )}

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

              {/* Dialog for Adding Veterans */}
              <Dialog open={showAddAssignmentDialog} onClose={() => !addingAssignments && setShowAddAssignmentDialog(false)}>
                <DialogTitle>Add Veterans from Waitlist</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Enter the number of veterans to add from the waitlist (1-100).
                  </Typography>
                  <TextField
                    autoFocus
                    fullWidth
                    label="Number of Veterans"
                    type="number"
                    value={assignmentCount}
                    onChange={(e) => setAssignmentCount(e.target.value)}
                    inputProps={{ min: 1, max: 100 }}
                    disabled={addingAssignments}
                  />
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => setShowAddAssignmentDialog(false)} disabled={addingAssignments}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handleAddAssignments}
                    variant="contained"
                    disabled={addingAssignments}
                  >
                    {addingAssignments ? 'Adding...' : 'Add'}
                  </Button>
                </DialogActions>
              </Dialog>

              {/* Dialog for Fixing Bus Mismatches */}
              <Dialog open={showBusMismatchDialog} onClose={() => !fixingBusMismatches && setShowBusMismatchDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Fix Bus Mismatches</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                  {busMismatchFixes.length > 0 ? (
                    <Stack spacing={2}>
                      <Alert severity="info">
                        This will reassign {busMismatchFixes.length} pair{busMismatchFixes.length !== 1 ? 's' : ''} to match bus assignments.
                      </Alert>
                      <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                        Changes to be made:
                      </Typography>
                      <Box sx={{ maxHeight: 300, overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 2 }}>
                        <Stack spacing={2}>
                          {busMismatchFixes.map((fix, index) => (
                            <Box key={fix.pairId} sx={{ pb: 1.5, '&:not(:last-child)': { borderBottom: '1px solid', borderColor: 'divider' } }}>
                              <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                                Pair {index + 1}: {fix.veteranName} & {fix.guardianName}
                              </Typography>
                              <Stack spacing={0.5} sx={{ ml: 2, fontSize: '0.875rem' }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                  <Typography variant="caption" color="text.secondary">
                                    Veteran Bus:
                                  </Typography>
                                  <Typography variant="caption">
                                    {fix.currentVeteranBus} → {fix.newBus}
                                  </Typography>
                                </Box>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                  <Typography variant="caption" color="text.secondary">
                                    Guardian Bus:
                                  </Typography>
                                  <Typography variant="caption">
                                    {fix.currentGuardianBus} → {fix.newBus}
                                  </Typography>
                                </Box>
                              </Stack>
                            </Box>
                          ))}
                        </Stack>
                      </Box>
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      No bus mismatches found to fix.
                    </Typography>
                  )}
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => setShowBusMismatchDialog(false)} disabled={fixingBusMismatches}>
                    Cancel
                  </Button>
                  {busMismatchFixes.length > 0 && (
                    <Button
                      onClick={handleApplyBusMismatchFixes}
                      variant="contained"
                      color="warning"
                      disabled={fixingBusMismatches}
                    >
                      {fixingBusMismatches ? 'Fixing...' : 'Apply Fixes'}
                    </Button>
                  )}
                </DialogActions>
              </Dialog>

              {/* Stats Section */}
              <FlightStatsSection stats={stats} flightId={flightId} />

              {/* Pairs Table */}
              <Stack spacing={2}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography variant="h5">
                    Participants ({pairs.length})
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <GuardianListPrintButton pairs={pairs} flightName={flight.name} flightDate={flight.flight_date} />
                    {canExport && flightId ? <FlightPacketPrintButton flightId={flightId} /> : null}
                    {canWriteRecords && pairs.some(p => p.busMismatch) && (
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={handlePreviewBusMismatchFixes}
                        color="warning"
                      >
                        Fix Bus Mismatches
                      </Button>
                    )}
                  </Stack>
                </Stack>

                {/* Status Snapshot */}
                {(() => {
                  const filteredPairsForDisplay = filterPairs(pairs, {
                    nameFilter,
                    statusFilter,
                    busFilter,
                    crewFilter,
                    planeFilter: effectivePlaneFilter,
                    assignedCallerFilter,
                    noGuardianOnly,
                    trainingTypeFilter: activityPreset === ACTIVITY_PRESETS.TRAINING ? trainingTypeFilter : [],
                    missingMailOnly: activityPreset === ACTIVITY_PRESETS.MAIL_CALL && missingMailOnly,
                  });
                  
                  const statusCounts = {
                    totalPairs: pairs.length,
                    ok: pairs.filter(p => !pairHasIssues(p)).length,
                    issues: pairs.filter(p => pairHasIssues(p)).length,
                    filtered: filteredPairsForDisplay.length,
                  };
                  
                  return (
                    <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
                      <Card sx={{ flex: '1 1 auto', minWidth: 130 }}>
                        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                          <Typography color="text.secondary" variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                            Pairs on flight
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {statusCounts.totalPairs}
                          </Typography>
                        </CardContent>
                      </Card>
                      <Card sx={{ flex: '1 1 auto', minWidth: 130 }}>
                        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                          <Typography color="text.secondary" variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                            OK
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 600, color: 'var(--mui-palette-success-main)' }}>
                            {statusCounts.ok}
                          </Typography>
                        </CardContent>
                      </Card>
                      <Card sx={{ flex: '1 1 auto', minWidth: 130 }}>
                        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                          <Typography color="text.secondary" variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                            Needs Attention
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 600, color: 'var(--mui-palette-error-main)' }}>
                            {statusCounts.issues}
                          </Typography>
                        </CardContent>
                      </Card>
                      <Card sx={{ flex: '1 1 auto', minWidth: 130 }}>
                        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                          <Typography color="text.secondary" variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                            In current view
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {statusCounts.filtered}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Stack>
                  );
                })()}

                {/* Roster Controls */}
                {(() => {
                  const allBuses = Array.from(new Set(
                    pairs.flatMap(p => p.people.map(person => person.bus)).filter(bus => bus && bus !== 'None')
                  )).sort();
                  
                  const allCallers = getUniqueAssignedCallers(pairs);
                  const trainingTypeOptions = getTrainingTypeOptions(pairs);
                  
                  return (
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
                          onClick={handleResetRosterFilters}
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
                                renderValue: (selected) => (
                                  selected.length === 0 ? 'All types' : selected.join(', ')
                                ),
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
                                <IconButton
                                  size="small"
                                  aria-label="Clear search"
                                  onClick={() => setNameFilter('')}
                                  edge="end"
                                >
                                  <XIcon size={16} />
                                </IconButton>
                              </InputAdornment>
                            ) : null,
                          }}
                        />
                        <TextField
                          select
                          size="small"
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                          sx={{ minWidth: 140 }}
                        >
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
                        <TextField
                          select
                          size="small"
                          value={busFilter}
                          onChange={(e) => setBusFilter(e.target.value)}
                          sx={{ minWidth: 140 }}
                        >
                          <MenuItem value="all">All Buses</MenuItem>
                          {allBuses.map(bus => (
                            <MenuItem key={bus} value={bus}>{bus}</MenuItem>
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
                          {allCallers.map(caller => (
                            <MenuItem key={caller} value={caller}>{caller}</MenuItem>
                          ))}
                        </TextField>
                      </Stack>
                    </Stack>
                  );
                })()}
                
                {/* Participants Grid */}
                {(() => {
                  // Apply filtering and sorting
                  const filteredPairs = filterPairs(pairs, {
                    nameFilter,
                    statusFilter,
                    busFilter,
                    crewFilter,
                    planeFilter: effectivePlaneFilter,
                    assignedCallerFilter,
                    noGuardianOnly,
                    trainingTypeFilter: activityPreset === ACTIVITY_PRESETS.TRAINING ? trainingTypeFilter : [],
                    missingMailOnly: activityPreset === ACTIVITY_PRESETS.MAIL_CALL && missingMailOnly,
                  });
                  const sortedPairs = sortPairs(filteredPairs, sortBy);

                  return (
                    <FlightDetailsGrid
                      pairs={sortedPairs}
                      onUpdate={handleUpdatePerson}
                      nameFilter={nameFilter}
                      statusFilter={statusFilter}
                      busFilter={busFilter}
                      onPairingComplete={handlePairingComplete}
                      flightId={flightId}
                      flightName={flight.name}
                      activityPreset={activityPreset}
                      guardiansFocus={activityPreset === ACTIVITY_PRESETS.TRAINING && trainingGuardiansFocus}
                      readOnly={!canWriteRecords || isCompleted}
                    />
                  );
                })()}
              </Stack>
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
