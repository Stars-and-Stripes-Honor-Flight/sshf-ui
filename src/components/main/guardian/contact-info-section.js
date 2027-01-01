'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Phone } from '@phosphor-icons/react/dist/ssr/Phone';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';
import { Controller } from 'react-hook-form';

import { AddressInformationCard } from '@/components/main/shared/address-information-card';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { PairingInformationCard } from '@/components/main/shared/pairing-information-card';
import { PhoneOutlinedField } from '@/components/main/shared/phone-outlined-field';

export function ContactInfoSection({
  control,
  errors,
  guardian,
  veteranPairingsRef,
  onManagePairing,
  onOpenHistory,
  watch,
  disabled = false,
}) {
  // Create entity object with form state for pairings
  const entityWithFormState = React.useMemo(() => {
    const formPairings = watch ? watch('veteran.pairings') : null;
    return {
      ...guardian,
      veteran: {
        ...guardian.veteran,
        pairings: formPairings || guardian.veteran?.pairings || [],
      },
    };
  }, [guardian, watch]);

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
      <AddressInformationCard control={control} errors={errors} emailGridProps={{ xs: 12 }} disabled={disabled} />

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
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="emerg_contact.address.phone"
                render={({ field }) => (
                  <PhoneOutlinedField
                    field={field}
                    label="Phone"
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
                name="emerg_contact.address.email"
                render={({ field }) => (
                  <FormControl error={Boolean(errors.emerg_contact?.address?.email)} fullWidth disabled={disabled}>
                    <InputLabel>Email</InputLabel>
                    <OutlinedInput {...field} />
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

      {/* Veteran Pairing Information Card */}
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
          cardId="veteran-pairings"
          cardRef={veteranPairingsRef}
          sx={{
            scrollMarginTop: {
              xs: 'calc(136px + var(--StickyHeaderBar-height, 0px))',
              md: 'calc(132px + var(--StickyHeaderBar-height, 0px))',
            },
          }}
          title="Veteran Pairing Information"
          icon={Users}
          pairingType="veteran"
          preferenceNotesFieldName="veteran.pref_notes"
          preferenceNotesPlaceholder="Veteran Preference Notes"
          onManagePairing={disabled ? undefined : onManagePairing}
          onOpenHistory={onOpenHistory}
          showHiddenFields={false}
          entity={entityWithFormState}
          disabled={disabled}
        />
      </Box>
    </Stack>
  );
}
