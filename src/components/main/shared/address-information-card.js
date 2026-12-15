'use client';

import * as React from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import { EnvelopeSimple } from '@phosphor-icons/react/dist/ssr/EnvelopeSimple';

import { FormSectionHeader } from './form-section-header';
import { AddressFields } from './address-fields';
import { FormTextField } from './form-text-field';
import { normalizeGridProps } from '@/components/main/shared/normalize-grid-props';

export function AddressInformationCard({
  control,
  errors,
  emailGridProps = { size: { xs: 12, md: 4 } },
  disabled = false,
  embedded = false,
}) {
  const normalizedEmailGrid = normalizeGridProps(emailGridProps);

  const fields = (
    <>
      <FormSectionHeader icon={EnvelopeSimple} title="Address Information" />
      <Grid container spacing={2}>
        <AddressFields
          control={control}
          errors={errors}
          showCounty
          showPhoneMbl
          showEmail={false}
          disabled={disabled}
        />
        <FormTextField
          control={control}
          name="address.email"
          label="Email"
          error={errors.address?.email}
          type="email"
          disabled={disabled}
          gridProps={normalizedEmailGrid}
        />
      </Grid>
    </>
  );

  if (embedded) {
    return (
      <div id="address-section">
        {fields}
      </div>
    );
  }

  return (
    <Card id="address-section" variant="outlined">
      <CardContent>{fields}</CardContent>
    </Card>
  );
}