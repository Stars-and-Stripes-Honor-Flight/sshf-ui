'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Phone } from '@phosphor-icons/react/dist/ssr/Phone';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';

import { AddressInformationCard } from '@/components/main/shared/address-information-card';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { FormTextField } from '@/components/main/shared/form-text-field';
import { PairingInformationCard } from '@/components/main/shared/pairing-information-card';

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
          color: 'primary.main',
          px: 2,
          pt: 2,
          scrollMarginTop: { xs: '112px', md: '104px' },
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
        sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}
      >
        <CardContent>
          <FormSectionHeader icon={Phone} title="Emergency Contact" />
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
              name="emerg_contact.address.phone"
              label="Phone"
              error={errors.emerg_contact?.address?.phone}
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
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
          </Grid>
        </CardContent>
      </Card>

      {/* Veteran Pairing Information Card */}
      <Box id="pairing-section" sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}>
        <PairingInformationCard
          control={control}
          errors={errors}
          cardId="veteran-pairings"
          cardRef={veteranPairingsRef}
          sx={{ scrollMarginTop: { xs: '136px', md: '132px' } }}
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
