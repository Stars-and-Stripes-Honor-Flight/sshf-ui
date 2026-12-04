'use client';

import * as React from 'react';
import { useWatch } from 'react-hook-form';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import { User } from '@phosphor-icons/react';
import { FormSectionHeader } from './form-section-header';
import { FormTextField } from './form-text-field';
import { FormSelectField } from './form-select-field';
import { NameFields } from './name-fields';
import { formatBirthDateLabelWithAge } from '@/lib/birth-date-age';
import { normalizeGridProps } from '@/components/main/shared/normalize-grid-props';

export function PersonalInformationCard({
  control,
  errors,
  nicknameGridProps,
  shirtSizeOptions,
  disabled = false,
  children,
}) {
  const birthDate = useWatch({ control, name: 'birth_date' });
  const birthDateLabel = formatBirthDateLabelWithAge('Birth Date', birthDate);
  return (
    <Card variant="outlined">
      <CardContent>
        <FormSectionHeader icon={User} title="Personal Information" />
        <Grid container spacing={2}>
          <NameFields
            control={control}
            errors={errors}
            disabled={disabled}
            showNickname={Boolean(nicknameGridProps)}
            {...(nicknameGridProps
              ? { nicknameGridProps: normalizeGridProps(nicknameGridProps) }
              : {})}
          />
          <FormTextField
            control={control}
            name="birth_date"
            label={birthDateLabel}
            error={errors.birth_date}
            required
            type="date"
            disabled={disabled}
            gridProps={{ size: { xs: 12, md: 6 } }}
          />
          <FormSelectField
            control={control}
            name="gender"
            label="Gender"
            error={errors.gender}
            required
            disabled={disabled}
            options={[
              { value: 'M', label: 'Male' },
              { value: 'F', label: 'Female' },
            ]}
            gridProps={{ size: { xs: 12, md: 3 } }}
          />
          {shirtSizeOptions ? (
            <FormSelectField
              control={control}
              name="shirt.size"
              label="Application Shirt Size"
              error={errors.shirt?.size}
              disabled={disabled}
              options={shirtSizeOptions}
              gridProps={{ size: { xs: 12, md: 3 } }}
            />
          ) : null}
          {children}
        </Grid>
      </CardContent>
    </Card>
  );
}