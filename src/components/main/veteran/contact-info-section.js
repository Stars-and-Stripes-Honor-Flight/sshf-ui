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
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { EnvelopeSimple } from '@phosphor-icons/react/dist/ssr/EnvelopeSimple';
import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { Phone } from '@phosphor-icons/react/dist/ssr/Phone';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';
import { useWatch } from 'react-hook-form';

import { paths } from '@/paths';
import { controls } from '@/styles/theme/controls';
import {
  CONTACT_COPY_ACTIONS,
  formatOverwriteMessage,
  planContactAddressCopy,
} from '@/lib/contact-address-copy';
import { AddressInformationCard } from '@/components/main/shared/address-information-card';
import { FormCheckboxField } from '@/components/main/shared/form-checkbox-field';
import { FormTextField } from '@/components/main/shared/form-text-field';
import { focusFormField } from '@/components/main/shared/form-section-navigation';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { PairingInformationCard } from '@/components/main/shared/pairing-information-card';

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
          scrollMarginTop: { xs: '112px', md: '104px' },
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
        sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}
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
            <FormTextField
              control={control}
              name="emerg_contact.name"
              label="Emergency Contact Name"
              error={errors.emerg_contact?.name}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="emerg_contact.relation"
              label="Relationship"
              error={errors.emerg_contact?.relation}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="emerg_contact.address.street"
              label="Street Address"
              error={errors.emerg_contact?.address?.street}
              disabled={disabled}
              gridProps={{ size: { xs: 12 } }}
            />
            <FormTextField
              control={control}
              name="emerg_contact.address.city"
              label="City"
              error={errors.emerg_contact?.address?.city}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="emerg_contact.address.state"
              label="State"
              error={errors.emerg_contact?.address?.state}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="emerg_contact.address.zip"
              label="ZIP Code"
              error={errors.emerg_contact?.address?.zip}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="emerg_contact.address.phone"
              label="Day Phone"
              error={errors.emerg_contact?.address?.phone}
              disabled={disabled}
              phone
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="emerg_contact.address.phone_mbl"
              label="Mobile Phone"
              error={errors.emerg_contact?.address?.phone_mbl}
              disabled={disabled}
              phone
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="emerg_contact.address.email"
              label="Email"
              error={errors.emerg_contact?.address?.email}
              disabled={disabled}
              type="email"
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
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
            <FormTextField
              control={control}
              name="alt_contact.name"
              label="Alternate Contact Name"
              error={errors.alt_contact?.name}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="alt_contact.relation"
              label="Relationship"
              error={errors.alt_contact?.relation}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="alt_contact.address.street"
              label="Street Address"
              error={errors.alt_contact?.address?.street}
              disabled={disabled}
              gridProps={{ size: { xs: 12 } }}
            />
            <FormTextField
              control={control}
              name="alt_contact.address.city"
              label="City"
              error={errors.alt_contact?.address?.city}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="alt_contact.address.state"
              label="State"
              error={errors.alt_contact?.address?.state}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="alt_contact.address.zip"
              label="ZIP Code"
              error={errors.alt_contact?.address?.zip}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="alt_contact.address.phone"
              label="Day Phone"
              error={errors.alt_contact?.address?.phone}
              disabled={disabled}
              phone
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="alt_contact.address.phone_mbl"
              label="Mobile Phone"
              error={errors.alt_contact?.address?.phone_mbl}
              disabled={disabled}
              phone
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="alt_contact.address.email"
              label="Email"
              error={errors.alt_contact?.address?.email}
              disabled={disabled}
              type="email"
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
          </Grid>
        </CardContent>
      </Card>

      {/* Guardian Information Card */}
      <Box>
        <Box id="pairing-section" sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}>
        <PairingInformationCard
          control={control}
          errors={errors}
          cardId="guardian-pairing"
          cardRef={guardianPairingRef}
          sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}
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
                size="medium"
                onClick={handleSearchForGuardian}
                sx={(theme) => {
                  const size = theme.controls ?? controls;
                  return {
                    borderRadius: size.radius,
                    textTransform: 'none',
                    fontWeight: size.fontWeight,
                    ml: 'auto',
                    minHeight: { xs: size.heightMobile, md: size.height },
                    '--Button-minHeight': { xs: size.heightMobile, md: size.height },
                    fontSize: size.fontSize,
                  };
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
        sx={{ scrollMarginTop: { xs: '112px', md: '104px' } }}
      >
        <CardContent>
          <FormSectionHeader icon={EnvelopeSimple} title="Mail Call Information" />
          <Grid container spacing={3}>
            <FormTextField
              control={control}
              name="mail_call.name"
              label="Contact Name"
              error={errors.mail_call?.name}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="mail_call.relation"
              label="Relationship"
              error={errors.mail_call?.relation}
              disabled={disabled}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="mail_call.notes"
              label="Notes"
              error={errors.mail_call?.notes}
              disabled={disabled}
              multiline
              rows={2}
              gridProps={{ size: { xs: 12 } }}
            />
            <FormTextField
              control={control}
              name="mail_call.address.phone"
              label="Mail Call Phone"
              error={errors.mail_call?.address?.phone}
              disabled={disabled}
              phone
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormTextField
              control={control}
              name="mail_call.address.email"
              label="Mail Call Email"
              error={errors.mail_call?.address?.email}
              disabled={disabled}
              type="email"
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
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
