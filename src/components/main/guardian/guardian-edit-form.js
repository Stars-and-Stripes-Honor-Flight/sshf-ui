'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import { Controller, useForm } from 'react-hook-form';
import { 
  Person,
  ArrowUp
} from '@phosphor-icons/react';

import { paths } from '@/paths';
import { logger } from '@/lib/default-logger';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { useUser } from '@/hooks/use-user';
import { toast } from '@/components/core/toaster';
import { api } from '@/lib/api';
import { getFlights, formatFlightNameForDisplay } from '@/lib/flights';
import { HistoryDialog } from '@/components/core/history-dialog';
import { GoodToFlyStatus } from '@/components/main/shared/good-to-fly-status';
import { StickyHeader } from '@/components/main/shared/sticky-header';
import { StatusChip, MedicalLevelChip } from '@/components/main/shared/status-chip';
import { PairingDisplay } from '@/components/main/shared/pairing-display';
import { EssentialInfoSection } from './essential-info-section';
import { ContactInfoSection } from './contact-info-section';
import { AdditionalDetailsSection } from './additional-details-section';
import { GuardianPairingDialog } from './guardian-pairing-dialog';
import { buildCopiedGuardianPayload } from './copy-guardian';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { focusFirstInvalidField, focusFormField, FormSectionNavigation } from '@/components/main/shared/form-section-navigation';

const FORM_SECTIONS = [
  { id: 'essential-section', label: 'Essential' },
  { id: 'medical-section', label: 'Medical' },
  { id: 'call-center-section', label: 'Call Center' },
  { id: 'flight-section', label: 'Flight' },
  { id: 'contact-section', label: 'Contact' },
  { id: 'pairing-section', label: 'Pairing' },
  { id: 'apparel-section', label: 'Apparel' },
];

const getStatusColor = (status) => {
  const colors = {
    'Active': 'success',
    'Flown': 'info',
    'Deceased': 'error',
    'Removed': 'error',
    'Future-Spring': 'warning',
    'Future-Fall': 'warning'
  };
  return colors[status] || 'default';
};

const getMedicalLevelColor = (level) => {
  const colors = {
    'A': 'success',
    'B': 'info',
    'C': 'warning',
    'D': 'error'
  };
  return colors[level] || 'default';
};


export function GuardianEditForm({ guardian, onNavigationReady, onNavigate }) {
  const { can } = usePermissions();
  const canWriteRecords = can(PERMISSIONS.RECORDS_WRITE);
  const { user } = useUser();
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);
  const [copying, setCopying] = React.useState(false);
  const [guardianRev, setGuardianRev] = React.useState(guardian._rev || '');
  const [savedGuardian, setSavedGuardian] = React.useState(guardian);
  
  // History dialog state
  const [historyDialogOpen, setHistoryDialogOpen] = React.useState(false);
  const [historyDialogData, setHistoryDialogData] = React.useState({ title: '', history: [] });
  
  // Pairing management dialog state
  const [pairingDialogOpen, setPairingDialogOpen] = React.useState(false);
  
  // Scroll state for "Back to Top" link
  const [showBackToTop, setShowBackToTop] = React.useState(false);
  
  // Flight state
  const [flightOptions, setFlightOptions] = React.useState([]);
  
  // Ref for the veteran pairings section
  const veteranPairingsRef = React.useRef(null);
  
  // Handle scroll to show/hide "Back to Top" link
  React.useEffect(() => {
    const handleScroll = () => {
      const scrollThreshold = 100;
      setShowBackToTop(window.scrollY > scrollThreshold);
    };

    window.addEventListener('scroll', handleScroll);
    // Check initial scroll position
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
  
  // Load and build flight options
  React.useEffect(() => {
    const flights = getFlights();
    
    // Build flight options - include all flights but mark completed ones as disabled
    const options = [
      { label: 'No Flight', value: '', disabled: false },
      ...flights.map(flight => ({
        label: formatFlightNameForDisplay(flight.name),
        value: flight.name, // Save flight name (e.g., 'SSHF-Test01') as it comes from API
        disabled: flight.completed || false // Disable if flight is completed
      }))
    ];
    
    setFlightOptions(options);
  }, []);
  
  // Helper function to open history dialog
  const handleOpenHistory = React.useCallback((title, history) => {
    setHistoryDialogData({ title, history: history || [] });
    setHistoryDialogOpen(true);
  }, []);
  
  // Helper function to close history dialog
  const handleCloseHistory = React.useCallback(() => {
    setHistoryDialogOpen(false);
  }, []);
  
  // Use shared navigation back hook
  const baseHandleGoBack = useNavigationBack();
  
  // Use the navigation handler from parent if provided, otherwise use base
  // Note: We keep a reference to baseHandleGoBack for use after successful save
  const handleGoBack = onNavigate || baseHandleGoBack;

  // Update _rev when guardian prop changes
  React.useEffect(() => {
    if (guardian._rev) {
      setGuardianRev(guardian._rev);
    }
  }, [guardian._rev]);

  React.useEffect(() => {
    setSavedGuardian(guardian);
  }, [guardian]);


  // Default values based on API structure
  const defaultValues = React.useMemo(() => ({
    _id: guardian._id || '',
    name: guardian.name || { first: '', middle: '', last: '', nickname: '' },
    address: guardian.address || { 
      street: '', 
      city: '', 
      county: '', 
      state: '', 
      zip: '', 
      phone_day: '', 
      phone_mbl: '', 
      email: '' 
    },
    birth_date: guardian.birth_date || '',
    gender: guardian.gender || '',
    occupation: guardian.occupation || '',
    app_date: guardian.app_date || '',
    notes: guardian.notes || { service: 'N', other: '' },
    medical: guardian.medical || { 
      level: '', 
      food_restriction: 'None', 
      can_push: false, 
      can_lift: false,
      limitations: '',
      experience: '',
      release: false,
      form: false
    },
    flight: guardian.flight || { 
      status: 'Active', 
      id: '', 
      group: '', 
      bus: '', 
      seat: '', 
      waiver: false, 
      vaccinated: false,
      training: 'None',
      training_complete: false,
      training_see_doc: false,
      training_notes: '',
      status_note: '',
      mediaWaiver: false,
      infection_test: false,
      nofly: false,
      booksOrdered: 0,
      confirmed_date: '',
      confirmed_by: '',
      paid: false,
      exempt: false
    },
    call: {
      assigned_to: '',
      notes: '',
      fm_number: '',
      how_heard_about: 'Unknown',
      email_sent: false,
      ...(guardian.call || {}),
      how_heard_about: guardian.call?.how_heard_about ?? 'Unknown',
    },
    emerg_contact: guardian.emerg_contact || { 
      name: '', 
      relation: '', 
      address: { 
        phone: '', 
        email: '' 
      } 
    },
    veteran: guardian.veteran || { 
      pref_notes: '',
      pairings: []
    },
    shirt: guardian.shirt || { size: 'None' },
    apparel: guardian.apparel || { 
      item: 'None',
      jacket_size: 'None', 
      shirt_size: 'None',
      delivery: 'None',
      date: '',
      by: '',
      notes: ''
    },
    accommodations: guardian.accommodations || { 
      hotel_name: '', 
      room_type: 'None', 
      arrival_date: '', 
      departure_date: '',
      arrival_time: '',
      arrival_flight: '',
      attend_banquette: false,
      banquette_guest: '',
      departure_time: '',
      departure_flight: '',
      notes: '' 
    },
    crew: {
      crew_position: guardian.crew?.crew_position ?? '',
      comms_username: guardian.crew?.comms_username ?? '',
    },
    metadata: guardian.metadata || {
      created_at: '',
      created_by: '',
      updated_at: '',
      updated_by: ''
    }
  }), [guardian]);

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
    watch,
    setValue,
    setError,
    reset,
    setFocus,
  } = useForm({
    defaultValues,
    shouldFocusError: false,
    // Removed zodResolver for simplicity
  });

  // Expose isDirty to parent component for unsaved changes detection
  React.useEffect(() => {
    if (onNavigationReady) {
      onNavigationReady({
        isDirty,
      });
    }
  }, [isDirty, onNavigationReady]);

  const handleInvalidSubmit = React.useCallback((formErrors) => {
    focusFirstInvalidField(formErrors, setFocus);
  }, [setFocus]);

  // Handle session storage veteranId for auto-opening dialog
  const hasAutoOpenedRef = React.useRef(false);
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const veteranId = sessionStorage.getItem('pairingVeteranId');
    if (veteranId && !pairingDialogOpen && !hasAutoOpenedRef.current) {
      // Mark that we're processing this veteranId to prevent duplicate runs
      hasAutoOpenedRef.current = true;
      // Auto-open dialog - the dialog component will handle selecting the veteran
      setPairingDialogOpen(true);
    }
  }, [pairingDialogOpen]);

  // Handle applying pairings from dialog
  const handleApplyPairings = React.useCallback((selectedVeterans) => {
    setValue('veteran.pairings', selectedVeterans);
    // No toast notification - changes will be saved when user clicks Save Changes
  }, [setValue]);

  // Handle detecting unsaved changes in pairing dialog
  const handlePairingHasChanges = React.useCallback((hasChanges) => {
    if (hasChanges) {
      // Mark form as dirty if there are unsaved changes
      setValue('veteran.pairings', watch('veteran.pairings') || [], { shouldDirty: true });
    }
  }, [setValue, watch]);

  const onSubmit = React.useCallback(
    async (data) => {
      const crewPosition = String(data.crew?.crew_position ?? '').trim();
      const commsUsername = String(data.crew?.comms_username ?? '').trim();
      if (crewPosition && !commsUsername) {
        setError('crew.comms_username', {
          type: 'manual',
          message: 'Comms username is required when a crew position is set',
        });
        focusFormField('crew.comms_username', setFocus);
        return;
      }

      try {
        setSaving(true);
        
        // Create clean payload with required fields
        const payload = {
          ...data,
          _rev: guardianRev,
          type: 'Guardian'
        };
        
        // Remove metadata (API handles this)
        delete payload.metadata;
        
        // Remove history arrays from nested objects
        if (payload.flight?.history) delete payload.flight.history;
        if (payload.veteran?.history) delete payload.veteran.history;
        if (payload.call?.history) delete payload.call.history;
        
        const updatedGuardian = await api.updateGuardian(data._id, payload);
        toast.success('Guardian updated successfully');

        if (updatedGuardian && typeof updatedGuardian === 'object') {
          setSavedGuardian(updatedGuardian);
          if (updatedGuardian._rev) {
            setGuardianRev(updatedGuardian._rev);
          }
        }
        
        // Reset form state to mark as clean - keep submitted values (including crew) with server rev
        reset({
          ...data,
          _rev: updatedGuardian._rev ?? data._rev,
          metadata: updatedGuardian.metadata ?? data.metadata,
        });
        
        // Stay on the current screen after save
      } catch (err) {
        logger.error(err);
        toast.error('Failed to update guardian: ' + (err.message || 'Unknown error'));
      } finally {
        setSaving(false);
      }
    },
    [guardianRev, reset, setError, setFocus]
  );

  const handleCopy = React.useCallback(async () => {
    if (!canWriteRecords || isDirty || saving || copying) {
      return;
    }

    try {
      setCopying(true);
      const copiedBy = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim();
      const payload = buildCopiedGuardianPayload(savedGuardian, { copiedBy });
      const created = await api.createGuardian(payload);
      toast.success('Guardian copied');
      router.push(created?._id ? paths.main.guardians.details(created._id) : paths.main.guardians.list);
    } catch (err) {
      logger.error(err);
      toast.error('Failed to copy guardian: ' + (err.message || 'Unknown error'));
    } finally {
      setCopying(false);
    }
  }, [canWriteRecords, copying, isDirty, router, savedGuardian, saving, user]);

  const watchStatus = watch('flight.status');
  const watchTraining = watch('flight.training');
  const watchMedicalLevel = watch('medical.level');
  
  // Determine if form should be disabled (Flown or Deceased status)
  const isStatusLocked = watchStatus === 'Flown' || watchStatus === 'Deceased';
  const isFormDisabled = isStatusLocked || !canWriteRecords;
  const isSaveDisabled = saving || !canWriteRecords || (isStatusLocked && !isDirty);

  // Scroll to section handler
  const handleScrollToSection = React.useCallback((sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const nickname = watch('name.nickname') || guardian.name?.nickname;
  const fullName = nickname 
    ? nickname 
    : `${watch('name.first') || ''} ${watch('name.last') || ''}`.trim() || `${guardian.name?.first || ''} ${guardian.name?.last || ''}`.trim();
  const displayName = nickname 
    ? `${watch('name.first') || guardian.name?.first || ''} ${watch('name.last') || guardian.name?.last || ''}`.trim()
    : null;
  const additionalInfo = null;

  return (
    <form 
      onSubmit={handleSubmit(onSubmit, handleInvalidSubmit)}
      style={{ paddingBottom: '128px' }}
    >
      <StickyHeader
        name={fullName}
        nickname={nickname}
        fullName={displayName}
        status={watchStatus || guardian.flight?.status}
        statusColor={getStatusColor(watchStatus || guardian.flight?.status)}
        additionalInfo={additionalInfo}
        type="guardian"
      />
      <FormSectionNavigation sections={FORM_SECTIONS} />
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 4, md: 2 }, width: '100%', alignItems: 'stretch' }}>
        <Box sx={{ width: { xs: '100%', md: '50%' }, flexShrink: 0, display: 'flex' }}>
          <Card 
            id="guardian-info"
            sx={{
              position: 'sticky',
              top: 24,
              backgroundColor: 'background.neutral',
              boxShadow: (theme) => theme.shadows[8],
              width: '100%',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <CardContent>
              <Stack spacing={3}>
                {/* Mobile: Person icon at top */}
                <Box
                  sx={{
                    height: '200px',
                    width: '100%',
                    backgroundColor: 'primary.lighter',
                    borderRadius: 2,
                    display: { xs: 'flex', md: 'none' },
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    boxShadow: (theme) => theme.shadows[4]
                  }}
                >
                  <Person 
                    size={120}
                    weight="duotone"
                    color="#ff9999"
                  />
                </Box>
                <Stack spacing={2}>
                  <Stack 
                    direction="row" 
                    spacing={2} 
                    alignItems="center" 
                    justifyContent="space-between"
                  >
                    <Stack spacing={0.5}>
                      {watch('name.nickname') || guardian.name?.nickname ? (
                        <>
                          <Typography 
                            variant="h4"
                            sx={{
                              fontWeight: 'bold',
                              color: 'primary.main'
                            }}
                          >
                            {watch('name.nickname') || guardian.name?.nickname}
                          </Typography>
                          <Typography 
                            variant="body2"
                            sx={{
                              color: 'text.secondary',
                              fontStyle: 'italic'
                            }}
                          >
                            {watch('name.first') || guardian.name?.first} {watch('name.last') || guardian.name?.last}
                          </Typography>
                        </>
                      ) : (
                        <Typography 
                          variant="h4"
                          sx={{
                            fontWeight: 'bold',
                            color: 'text.primary'
                          }}
                        >
                          {watch('name.first') || guardian.name?.first} {watch('name.last') || guardian.name?.last}
                        </Typography>
                      )}
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <StatusChip status={watchStatus || 'No Status'} getStatusColor={getStatusColor} />
                      <MedicalLevelChip level={watchMedicalLevel} getMedicalLevelColor={getMedicalLevelColor} />
                    </Stack>
                  </Stack>
                  <Divider />
                  {/* Mobile: Single column info (below name) */}
                  <Stack spacing={2} sx={{ display: { xs: 'block', md: 'none' } }}>
                    <Typography variant="body2">
                      {watchTraining ? `Training: ${watchTraining}` : 'No Training Completed'}
                    </Typography>
                    <Divider />
                    {/* Veteran Pairings Display - Mobile */}
                    <PairingDisplay
                      pairings={watch('veteran.pairings') || guardian.veteran?.pairings || []}
                      type="veteran"
                      onManageClick={isFormDisabled ? undefined : () => setPairingDialogOpen(true)}
                    />
                  </Stack>
                  {/* Desktop/Tablet: Two-column layout (icon left, training info right) */}
                  <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 3 }}>
                    <Box sx={{ flex: '2 1 0%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Box
                        sx={{
                          height: '200px',
                          width: '200px',
                          backgroundColor: 'primary.lighter',
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          boxShadow: (theme) => theme.shadows[4]
                        }}
                      >
                        <Person 
                          size={120}
                          weight="duotone"
                          color="#ff9999"
                        />
                      </Box>
                      <Stack spacing={1} sx={{ mt: 2, alignItems: 'center', textAlign: 'center' }}>
                        <Typography
                          variant="h6"
                          sx={{
                            fontWeight: 'medium'
                          }}
                        >
                          Guardian
                        </Typography>
                      </Stack>
                    </Box>
                    <Box sx={{ flex: '1 1 0%' }}>
                      <Stack spacing={2}>
                        <Typography variant="subtitle1">
                          {watchTraining ? `Training: ${watchTraining}` : 'No Training Completed'}
                        </Typography>
                        <Divider />
                        {/* Veteran Pairings Display - Desktop */}
                        <PairingDisplay
                          pairings={watch('veteran.pairings') || guardian.veteran?.pairings || []}
                          type="veteran"
                          onManageClick={isFormDisabled ? undefined : () => setPairingDialogOpen(true)}
                        />
                        <Divider />
                        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                          <Controller
                            control={control}
                            name="app_date"
                            render={({ field }) => (
                              <FormControl error={Boolean(errors.app_date)} fullWidth disabled={isFormDisabled}>
                                <InputLabel>Application Date</InputLabel>
                                <OutlinedInput {...field} type="date" />
                                {errors.app_date ? <FormHelperText>{errors.app_date.message}</FormHelperText> : null}
                              </FormControl>
                            )}
                          />
                        </Box>
                      </Stack>
                    </Box>
                  </Box>
                </Stack>
                <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                  <Divider sx={{ my: 2 }} />
                  <Controller
                    control={control}
                    name="app_date"
                    render={({ field }) => (
                      <FormControl error={Boolean(errors.app_date)} fullWidth disabled={isFormDisabled}>
                        <InputLabel>Application Date</InputLabel>
                        <OutlinedInput {...field} type="date" />
                        {errors.app_date ? <FormHelperText>{errors.app_date.message}</FormHelperText> : null}
                      </FormControl>
                    )}
                  />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>
        <Box sx={{ width: { xs: '100%', md: '50%' }, flexShrink: 0, pr: { md: 3 }, ml: { md: 0 }, display: 'flex' }}>
          <Box sx={{ width: '100%', display: 'flex' }}>
            <GoodToFlyStatus data={watch()} type="guardian" onScrollToSection={handleScrollToSection} />
          </Box>
        </Box>
      </Box>
      <Grid container spacing={4} sx={{ mt: 4 }}>
        <Grid xs={12} md={12}>
          <Stack spacing={4}>
            {/* Essential Information Group */}
            <EssentialInfoSection
              control={control}
              errors={errors}
              guardian={guardian}
              onOpenHistory={handleOpenHistory}
              flightOptions={flightOptions}
              disabled={isFormDisabled}
            />

            {/* Contact Information Group */}
            <ContactInfoSection
              control={control}
              errors={errors}
              guardian={guardian}
              veteranPairingsRef={veteranPairingsRef}
              onManagePairing={() => setPairingDialogOpen(true)}
              onOpenHistory={handleOpenHistory}
              watch={watch}
              disabled={isFormDisabled}
            />

            {/* Additional Details Group */}
            <AdditionalDetailsSection
              control={control}
              errors={errors}
              disabled={isFormDisabled}
            />
          </Stack>
        </Grid>
      </Grid>
      <Box
        role="region"
        aria-label="Save changes"
        sx={{
          position: 'fixed',
          bottom: 0,
          left: { xs: 0, lg: 'var(--SideNav-width)' },
          right: 0,
          padding: 2,
          backgroundColor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
          zIndex: 1000,
          backdropFilter: 'blur(20px)',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 2
        }}
      >
        {canWriteRecords && (
          <Box sx={{ mr: showBackToTop ? 0 : 'auto' }}>
            <Tooltip
              title={isDirty ? 'Save or cancel your changes before copying this guardian.' : ''}
              placement="top"
            >
              <span>
                <Button
                  variant="outlined"
                  onClick={handleCopy}
                  disabled={isDirty || saving || copying}
                  sx={{
                    borderRadius: 2,
                    fontWeight: 'medium',
                    '--Button-minHeight': { xs: '44px', md: '40px' },
                  }}
                >
                  {copying ? 'Copying...' : 'Copy to New Guardian'}
                </Button>
              </span>
            </Tooltip>
          </Box>
        )}
        {showBackToTop && (
          <Box
            component="button"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              color: 'text.secondary',
              textDecoration: 'none',
              fontSize: '0.875rem',
              cursor: 'pointer',
              marginRight: 'auto',
              background: 'none',
              border: 'none',
              padding: 0,
              font: 'inherit',
              '&:hover': {
                color: 'primary.main',
                textDecoration: 'underline'
              }
            }}
          >
            <ArrowUp size={16} />
            Back to Top
          </Box>
        )}
        <Stack direction="row" spacing={2}>
          <Button
            color="inherit"
            onClick={handleGoBack}
            sx={{
              borderRadius: 2,
              fontWeight: 'medium'
            }}
          >
            Cancel
          </Button>
          <Tooltip
            title={!canWriteRecords ? "You do not have permission to edit this record." : isStatusLocked && !isDirty ? "No changes to save. Change status to edit other fields." : ""}
            placement="top"
          >
            <span>
              <Button 
                type="submit" 
                variant="contained"
                disabled={isSaveDisabled}
                sx={{
                  borderRadius: 2,
                  fontWeight: 'medium',
                  boxShadow: (theme) => theme.shadows[4],
                  '--Button-minHeight': { xs: '44px', md: '40px' },
                }}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Box>
      <HistoryDialog
        open={historyDialogOpen}
        onClose={handleCloseHistory}
        history={historyDialogData.history}
        title={historyDialogData.title}
      />
      <GuardianPairingDialog
        open={pairingDialogOpen}
        onClose={() => setPairingDialogOpen(false)}
        onApply={handleApplyPairings}
        onHasChanges={handlePairingHasChanges}
        currentPairings={watch('veteran.pairings') || guardian.veteran?.pairings || []}
        preferenceNotes={watch('veteran.pref_notes') || guardian.veteran?.pref_notes || ''}
      />
    </form>
  );
}
