'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { EnvelopeSimple, MagnifyingGlass, Phone, Users } from '@phosphor-icons/react';
import { Controller } from 'react-hook-form';

import { paths } from '@/paths';
import { AddressInformationCard } from '@/components/main/shared/address-information-card';
import { FormCheckboxField } from '@/components/main/shared/form-checkbox-field';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { PairingInformationCard } from '@/components/main/shared/pairing-information-card';
import { PhoneOutlinedField } from '@/components/main/shared/phone-outlined-field';

export function ContactInfoSection({
  control,
  errors,
  veteran,
  onOpenHistory,
  guardianPairingRef,
  onManagePairing,
  watch,
  disabled = false,
}) {
  const router = useRouter();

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
          color: 'primary.main',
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
          <FormSectionHeader icon={Phone} title="Emergency Contact" />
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
          <FormSectionHeader icon={Phone} title="Alternate Contact" />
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
        sx={{ scrollMarginTop: { xs: '112px', md: '104px' } }}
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
    </Stack>
  );
}
