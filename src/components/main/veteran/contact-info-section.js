'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { EnvelopeSimple } from '@phosphor-icons/react/dist/ssr/EnvelopeSimple';
import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { Phone } from '@phosphor-icons/react/dist/ssr/Phone';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';
import { Controller, useWatch } from 'react-hook-form';

import { paths } from '@/paths';
import {
  CONTACT_COPY_ACTIONS,
  formatOverwriteMessage,
  planContactAddressCopy,
} from '@/lib/contact-address-copy';
import { AddressInformationCard } from '@/components/main/shared/address-information-card';
import { FormCheckboxField } from '@/components/main/shared/form-checkbox-field';
import { focusFormField } from '@/components/main/shared/form-section-navigation';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { PairingInformationCard } from '@/components/main/shared/pairing-information-card';
import { PhoneOutlinedField } from '@/components/main/shared/phone-outlined-field';

const VETERAN_WATCH_FIELDS = [
  'address.street',
  'address.city',
  'address.state',
  'address.zip',
  'address.phone_day',
  'address.phone_mbl',
];

const EMERGENCY_WATCH_FIELDS = [
  'emerg_contact.address.street',
  'emerg_contact.address.city',
  'emerg_contact.address.state',
  'emerg_contact.address.zip',
  'emerg_contact.address.phone',
  'emerg_contact.address.phone_mbl',
  'emerg_contact.address.email',
];

const COPY_ANNOUNCEMENTS = {
  [CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY]: 'Emergency contact address filled from veteran address.',
  [CONTACT_COPY_ACTIONS.VETERAN_TO_ALTERNATE]: 'Alternate contact address filled from veteran address.',
  [CONTACT_COPY_ACTIONS.EMERGENCY_TO_ALTERNATE]:
    'Alternate contact address filled from emergency contact address.',
};

const COPY_BUTTON_SX = {
  borderRadius: 1,
  textTransform: 'none',
  fontWeight: 'medium',
  '--Button-minHeight': { xs: '44px', sm: '32px' },
  minHeight: { xs: '44px', sm: '32px' },
};

function hasAnyNonEmptyValue(values) {
  return Array.isArray(values) && values.some((value) => value != null && String(value).trim() !== '');
}

function CopyActionButton({ label, ariaLabel, isDisabled, emptyHelperText, helperId, onClick }) {
  return (
    <Stack spacing={0.5} alignItems="flex-start">
      <Button
        type="button"
        variant="outlined"
        size="small"
        disabled={isDisabled}
        aria-label={ariaLabel}
        aria-describedby={emptyHelperText ? helperId : undefined}
        onClick={onClick}
        sx={COPY_BUTTON_SX}
      >
        {label}
      </Button>
      {emptyHelperText ? (
        <Typography id={helperId} variant="caption" color="text.secondary">
          {emptyHelperText}
        </Typography>
      ) : null}
    </Stack>
  );
}

export function ContactInfoSection({
  control,
  errors,
  veteran,
  onOpenHistory,
  guardianPairingRef,
  onManagePairing,
  watch,
  getValues,
  setValue,
  setFocus,
  canWrite = true,
  disabled = false,
}) {
  const router = useRouter();
  const dialogTitleId = React.useId();
  const dialogDescId = React.useId();
  const v1HelperId = React.useId();
  const v2HelperId = React.useId();
  const v3HelperId = React.useId();

  const skipRestoreFocusRef = React.useRef(false);
  const [confirmState, setConfirmState] = React.useState(null);
  const [pendingFocusField, setPendingFocusField] = React.useState(null);
  const [announcement, setAnnouncement] = React.useState('');

  const veteranAddressValues = useWatch({ control, name: VETERAN_WATCH_FIELDS });
  const emergencyAddressValues = useWatch({ control, name: EMERGENCY_WATCH_FIELDS });

  const hasVeteranAddress = hasAnyNonEmptyValue(veteranAddressValues);
  const hasEmergencyAddress = hasAnyNonEmptyValue(emergencyAddressValues);

  React.useEffect(() => {
    if (pendingFocusField && !confirmState) {
      focusFormField(pendingFocusField, setFocus || (() => {}));
      setPendingFocusField(null);
    }
  }, [pendingFocusField, confirmState, setFocus]);

  const applyCopy = React.useCallback(
    (actionKey, updates) => {
      for (const { target, value } of updates) {
        setValue(target, value, { shouldDirty: true });
      }
      setAnnouncement(COPY_ANNOUNCEMENTS[actionKey] || '');
      setPendingFocusField(updates[0].target);
    },
    [setValue]
  );

  const handleCopyClick = React.useCallback(
    (actionKey) => {
      if (disabled || !getValues || !setValue) {
        return;
      }

      const plan = planContactAddressCopy(actionKey, getValues());
      if (plan.nothingToCopy || plan.updates.length === 0) {
        return;
      }

      if (plan.overwrites.length > 0) {
        skipRestoreFocusRef.current = false;
        setConfirmState({
          actionKey,
          updates: plan.updates,
          overwrites: plan.overwrites,
        });
        return;
      }

      applyCopy(actionKey, plan.updates);
    },
    [applyCopy, disabled, getValues, setValue]
  );

  const handleCancelConfirm = React.useCallback(() => {
    skipRestoreFocusRef.current = false;
    setConfirmState(null);
  }, []);

  const handleConfirmReplace = React.useCallback(() => {
    if (!confirmState) {
      return;
    }
    const { actionKey, updates } = confirmState;
    skipRestoreFocusRef.current = true;
    setConfirmState(null);
    applyCopy(actionKey, updates);
  }, [applyCopy, confirmState]);

  const handleSearchForGuardian = () => {
    // Get preference notes text and extract the last word (likely the last name)
    const prefNotes = watch ? watch('guardian.pref_notes') || '' : veteran.guardian?.pref_notes || '';
    const trimmedNotes = prefNotes.trim();

    // Split by space and take the last word as the search query
    const words = trimmedNotes.split(/\s+/).filter((word) => word.length > 0);
    const searchQuery = words.length > 0 ? words[words.length - 1] : '';

    // Store veteranId in session storage for pairing flow (instead of URL to avoid extra back button presses)
    if (typeof window !== 'undefined' && veteran._id) {
      sessionStorage.setItem('pairingVeteranId', veteran._id);
    }

    // Navigate to search page with preference notes as search query
    const params = new URLSearchParams();
    if (searchQuery) {
      // Use the last word from preference notes as the lastName search parameter
      params.append('lastName', searchQuery);
    }

    const searchUrl = params.toString() ? `${paths.main.search.list}?${params.toString()}` : paths.main.search.list;
    router.push(searchUrl);
  };

  return (
    <Stack spacing={3}>
      <Typography
        variant="h5"
        id="contact-section"
        tabIndex={-1}
        sx={{
          fontWeight: 'bold',
          color: 'primary.text',
          px: 2,
          pt: 2,
          scrollMarginTop: {
            xs: 'calc(112px + var(--StickyHeaderBar-height, 0px))',
            md: 'calc(104px + var(--StickyHeaderBar-height, 0px))',
          },
        }}
      >
        Contact Information
      </Typography>

      {/* Address Information Card */}
      <AddressInformationCard
        control={control}
        errors={errors}
        emailGridProps={{ xs: 12, md: 4 }}
        disabled={disabled}
      />

      {/* Emergency Contact Card */}
      <Card
        id="emergency-contact-section"
        elevation={2}
        sx={{
          scrollMarginTop: {
            xs: 'calc(136px + var(--StickyHeaderBar-height, 0px))',
            md: 'calc(132px + var(--StickyHeaderBar-height, 0px))',
          },
        }}
      >
        <CardContent>
          <FormSectionHeader
            icon={Phone}
            title="Emergency Contact"
            actions={
              canWrite ? (
                <CopyActionButton
                  label="Copy Veteran Address"
                  ariaLabel="Copy veteran address to emergency contact"
                  isDisabled={disabled || !hasVeteranAddress}
                  emptyHelperText={!disabled && !hasVeteranAddress ? 'No veteran address to copy.' : null}
                  helperId={v1HelperId}
                  onClick={() => handleCopyClick(CONTACT_COPY_ACTIONS.VETERAN_TO_EMERGENCY)}
                />
              ) : null
            }
          />
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.name"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.emerg_contact?.name)} fullWidth disabled={disabled}>
                    <InputLabel>Emergency Contact Name</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.emerg_contact?.name && <FormHelperText>{errors.emerg_contact.name.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.relation"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.emerg_contact?.relation)} fullWidth disabled={disabled}>
                    <InputLabel>Relationship</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.emerg_contact?.relation && (
                      <FormHelperText>{errors.emerg_contact.relation.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={12}>
              <Controller
                control={control}
                name="emerg_contact.address.street"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.emerg_contact?.address?.street)} fullWidth disabled={disabled}>
                    <InputLabel>Street Address</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.emerg_contact?.address?.street && (
                      <FormHelperText>{errors.emerg_contact.address.street.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.address.city"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.emerg_contact?.address?.city)} fullWidth disabled={disabled}>
                    <InputLabel>City</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.emerg_contact?.address?.city && (
                      <FormHelperText>{errors.emerg_contact.address.city.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.address.state"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.emerg_contact?.address?.state)} fullWidth disabled={disabled}>
                    <InputLabel>State</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.emerg_contact?.address?.state && (
                      <FormHelperText>{errors.emerg_contact.address.state.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.address.zip"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.emerg_contact?.address?.zip)} fullWidth disabled={disabled}>
                    <InputLabel>ZIP Code</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.emerg_contact?.address?.zip && (
                      <FormHelperText>{errors.emerg_contact.address.zip.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.address.phone"
                render={({ field }) => (
                  <PhoneOutlinedField
                    field={field}
                    label="Day Phone"
                    error={errors.emerg_contact?.address?.phone}
                    disabled={disabled}
                    helperText={errors.emerg_contact?.address?.phone?.message}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.address.phone_mbl"
                render={({ field }) => (
                  <PhoneOutlinedField
                    field={field}
                    label="Mobile Phone"
                    error={errors.emerg_contact?.address?.phone_mbl}
                    disabled={disabled}
                    helperText={errors.emerg_contact?.address?.phone_mbl?.message}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.address.email"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.emerg_contact?.address?.email)} fullWidth disabled={disabled}>
                    <InputLabel>Email</InputLabel>
                    <OutlinedInput {...field} type="email" />
                    {errors.emerg_contact?.address?.email && (
                      <FormHelperText>{errors.emerg_contact.address.email.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Alternate Contact Card */}
      <Card elevation={2}>
        <CardContent>
          <FormSectionHeader
            icon={Phone}
            title="Alternate Contact"
            actions={
              canWrite ? (
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <CopyActionButton
                    label="Copy Veteran Address"
                    ariaLabel="Copy veteran address to alternate contact"
                    isDisabled={disabled || !hasVeteranAddress}
                    emptyHelperText={!disabled && !hasVeteranAddress ? 'No veteran address to copy.' : null}
                    helperId={v2HelperId}
                    onClick={() => handleCopyClick(CONTACT_COPY_ACTIONS.VETERAN_TO_ALTERNATE)}
                  />
                  <CopyActionButton
                    label="Copy Emergency Contact Address"
                    ariaLabel="Copy emergency contact address to alternate contact"
                    isDisabled={disabled || !hasEmergencyAddress}
                    emptyHelperText={
                      !disabled && !hasEmergencyAddress ? 'No emergency contact address to copy.' : null
                    }
                    helperId={v3HelperId}
                    onClick={() => handleCopyClick(CONTACT_COPY_ACTIONS.EMERGENCY_TO_ALTERNATE)}
                  />
                </Stack>
              ) : null
            }
          />
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="alt_contact.name"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.alt_contact?.name)} fullWidth disabled={disabled}>
                    <InputLabel>Alternate Contact Name</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.alt_contact?.name && <FormHelperText>{errors.alt_contact.name.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="alt_contact.relation"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.alt_contact?.relation)} fullWidth disabled={disabled}>
                    <InputLabel>Relationship</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.alt_contact?.relation && (
                      <FormHelperText>{errors.alt_contact.relation.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={12}>
              <Controller
                control={control}
                name="alt_contact.address.street"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.alt_contact?.address?.street)} fullWidth disabled={disabled}>
                    <InputLabel>Street Address</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.alt_contact?.address?.street && (
                      <FormHelperText>{errors.alt_contact.address.street.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="alt_contact.address.city"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.alt_contact?.address?.city)} fullWidth disabled={disabled}>
                    <InputLabel>City</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.alt_contact?.address?.city && (
                      <FormHelperText>{errors.alt_contact.address.city.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="alt_contact.address.state"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.alt_contact?.address?.state)} fullWidth disabled={disabled}>
                    <InputLabel>State</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.alt_contact?.address?.state && (
                      <FormHelperText>{errors.alt_contact.address.state.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="alt_contact.address.zip"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.alt_contact?.address?.zip)} fullWidth disabled={disabled}>
                    <InputLabel>ZIP Code</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.alt_contact?.address?.zip && (
                      <FormHelperText>{errors.alt_contact.address.zip.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="alt_contact.address.phone"
                render={({ field }) => (
                  <PhoneOutlinedField
                    field={field}
                    label="Day Phone"
                    error={errors.alt_contact?.address?.phone}
                    disabled={disabled}
                    helperText={errors.alt_contact?.address?.phone?.message}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="alt_contact.address.phone_mbl"
                render={({ field }) => (
                  <PhoneOutlinedField
                    field={field}
                    label="Mobile Phone"
                    error={errors.alt_contact?.address?.phone_mbl}
                    disabled={disabled}
                    helperText={errors.alt_contact?.address?.phone_mbl?.message}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="alt_contact.address.email"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.alt_contact?.address?.email)} fullWidth disabled={disabled}>
                    <InputLabel>Email</InputLabel>
                    <OutlinedInput {...field} type="email" />
                    {errors.alt_contact?.address?.email && (
                      <FormHelperText>{errors.alt_contact.address.email.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Guardian Information Card */}
      <Box>
        <Box
          id="pairing-section"
          sx={{
            scrollMarginTop: {
              xs: 'calc(136px + var(--StickyHeaderBar-height, 0px))',
              md: 'calc(132px + var(--StickyHeaderBar-height, 0px))',
            },
          }}
        >
        <PairingInformationCard
          control={control}
          errors={errors}
          cardId="guardian-pairing"
          cardRef={guardianPairingRef}
          sx={{
            scrollMarginTop: {
              xs: 'calc(136px + var(--StickyHeaderBar-height, 0px))',
              md: 'calc(132px + var(--StickyHeaderBar-height, 0px))',
            },
          }}
          title="Guardian Pairing Information"
          icon={Users}
          pairingType="guardian"
          preferenceNotesFieldName="guardian.pref_notes"
          preferenceNotesPlaceholder="Guardian Preference Notes"
          onManagePairing={onManagePairing}
          onOpenHistory={onOpenHistory}
          showHiddenFields={true}
          entity={veteran}
          watch={watch}
          disabled={disabled}
          searchButton={
            watch && (watch('guardian.pref_notes') || '').trim() ? (
              <Button
                startIcon={<MagnifyingGlass size={18} weight="bold" />}
                variant="outlined"
                size="small"
                onClick={handleSearchForGuardian}
                sx={{
                  borderRadius: 1,
                  textTransform: 'none',
                  fontWeight: 'medium',
                  ml: 'auto',
                }}
              >
                Search for Guardian
              </Button>
            ) : null
          }
        />
        </Box>
      </Box>

      {/* Mail Call Information Card */}
      <Card
        id="mail-apparel-section"
        elevation={2}
        sx={{
          scrollMarginTop: {
            xs: 'calc(112px + var(--StickyHeaderBar-height, 0px))',
            md: 'calc(104px + var(--StickyHeaderBar-height, 0px))',
          },
        }}
      >
        <CardContent>
          <FormSectionHeader icon={EnvelopeSimple} title="Mail Call Information" />
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="mail_call.name"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.mail_call?.name)} fullWidth disabled={disabled}>
                    <InputLabel>Contact Name</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.mail_call?.name && <FormHelperText>{errors.mail_call.name.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="mail_call.relation"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.mail_call?.relation)} fullWidth disabled={disabled}>
                    <InputLabel>Relationship</InputLabel>
                    <OutlinedInput {...field} />
                    {errors.mail_call?.relation && <FormHelperText>{errors.mail_call.relation.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={12}>
              <Controller
                control={control}
                name="mail_call.notes"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.mail_call?.notes)} fullWidth disabled={disabled}>
                    <InputLabel>Notes</InputLabel>
                    <OutlinedInput {...field} multiline rows={2} />
                    {errors.mail_call?.notes && <FormHelperText>{errors.mail_call.notes.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="mail_call.address.phone"
                render={({ field }) => (
                  <PhoneOutlinedField
                    field={field}
                    label="Mail Call Phone"
                    error={errors.mail_call?.address?.phone}
                    disabled={disabled}
                    helperText={errors.mail_call?.address?.phone?.message}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="mail_call.address.email"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.mail_call?.address?.email)} fullWidth disabled={disabled}>
                    <InputLabel>Mail Call Email</InputLabel>
                    <OutlinedInput {...field} type="email" />
                    {errors.mail_call?.address?.email ? (
                      <FormHelperText>{errors.mail_call.address.email.message}</FormHelperText>
                    ) : null}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormCheckboxField
                control={control}
                name="mail_call.received"
                label="Mail Call Received"
                disabled={disabled}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormCheckboxField
                control={control}
                name="mail_call.adopt"
                label="Mail Call Adoption"
                disabled={disabled}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>
      <Box
        role="status"
        aria-live="polite"
        aria-atomic="true"
        sx={{
          position: 'absolute',
          width: 1,
          height: 1,
          p: 0,
          m: -1,
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        {announcement}
      </Box>
      <Dialog
        open={Boolean(confirmState)}
        onClose={handleCancelConfirm}
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogDescId}
        disableRestoreFocus={skipRestoreFocusRef.current}
        maxWidth="sm"
        fullWidth
        slotProps={{
          transition: { timeout: 0 },
          paper: {
            sx: {
              borderRadius: 2,
            },
          },
        }}
      >
        <DialogTitle id={dialogTitleId} sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Replace existing contact address?
        </DialogTitle>
        <DialogContent dividers>
          <Typography id={dialogDescId} variant="body1">
            {formatOverwriteMessage(confirmState?.overwrites)}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button type="button" onClick={handleCancelConfirm} color="inherit" autoFocus>
            Cancel
          </Button>
          <Button type="button" onClick={handleConfirmReplace} variant="contained">
            Replace
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
