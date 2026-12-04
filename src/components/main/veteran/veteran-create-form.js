'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm, useWatch } from 'react-hook-form';

import { paths } from '@/paths';
import { logger } from '@/lib/default-logger';
import { toast } from '@/components/core/toaster';
import { api } from '@/lib/api';
import { veteranCreateSchema } from '@/schemas/veteran';
import { AddressInformationCard } from '@/components/main/shared/address-information-card';
import { CreateFormActions } from '@/components/main/shared/create-form-actions';
import { FormSelectField } from '@/components/main/shared/form-select-field';
import { FormTextField } from '@/components/main/shared/form-text-field';
import { NameFields } from '@/components/main/shared/name-fields';
import { formatBirthDateLabelWithAge } from '@/lib/birth-date-age';

const branchOptions = [
  { value: '', label: 'Select a branch' },
  { value: 'Army', label: 'Army' },
  { value: 'Air Force', label: 'Air Force' },
  { value: 'Navy', label: 'Navy' },
  { value: 'Marines', label: 'Marines' },
  { value: 'Coast Guard', label: 'Coast Guard' },
];

const warEraOptions = [
  { value: '', label: 'Select war era' },
  { value: 'WWII', label: 'WWII' },
  { value: 'Korea', label: 'Korea' },
  { value: 'Vietnam', label: 'Vietnam' },
  { value: 'Cold War', label: 'Cold War' },
  { value: 'Gulf War', label: 'Gulf War' },
  { value: 'Afghanistan', label: 'Afghanistan' },
  { value: 'Iraq', label: 'Iraq' },
  { value: 'Other', label: 'Other' },
];

const defaultValues = {
  name: {
    first: '',
    middle: '',
    last: '',
    nickname: '',
  },
  address: {
    street: '',
    city: '',
    county: '',
    state: '',
    zip: '',
    phone_day: '',
    phone_eve: '',
    phone_mbl: '',
    email: '',
  },
  service: {
    branch: '',
  },
  birth_date: '',
  gender: 'M',
  vet_type: '',
};

export function VeteranCreateForm() {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({ defaultValues, resolver: zodResolver(veteranCreateSchema) });

  const birthDate = useWatch({ control, name: 'birth_date' });
  const birthDateLabel = formatBirthDateLabelWithAge('Birth Date', birthDate);

  const onSubmit = React.useCallback(
    async (data) => {
      try {
        const created = await api.createVeteran({ ...data, type: 'Veteran' });
        toast.success('Veteran created');
        router.push(created?._id ? paths.main.veterans.details(created._id) : paths.main.veterans.list);
      } catch (err) {
        logger.error(err);
        toast.error('Failed to create veteran: ' + (err.message || 'Unknown error'));
      }
    },
    [router]
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} style={{ paddingBottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
      <Card>
        <CardContent>
          <Stack divider={<Divider />} spacing={4}>
            <Stack spacing={3}>
              <Typography variant="h6">Basic Information</Typography>
              <Grid container spacing={2}>
                <NameFields control={control} errors={errors} showNickname={false} />
                <FormTextField
                  control={control}
                  name="birth_date"
                  label={birthDateLabel}
                  error={errors.birth_date}
                  required
                  type="date"
                  gridProps={{ size: { xs: 12, md: 6 } }}
                />
                <FormSelectField
                  control={control}
                  name="gender"
                  label="Gender"
                  error={errors.gender}
                  required
                  options={[
                    { value: 'M', label: 'Male' },
                    { value: 'F', label: 'Female' },
                  ]}
                  gridProps={{ size: { xs: 12, md: 6 } }}
                />
                <FormSelectField
                  control={control}
                  name="service.branch"
                  label="Branch"
                  error={errors.service?.branch}
                  required
                  options={branchOptions}
                  gridProps={{ size: { xs: 12, md: 3 } }}
                />
                <FormSelectField
                  control={control}
                  name="vet_type"
                  label="War Era"
                  error={errors.vet_type}
                  required
                  options={warEraOptions}
                  gridProps={{ size: { xs: 12, md: 3 } }}
                />
              </Grid>
            </Stack>

            <Stack spacing={3}>
              <Typography variant="h6">Contact Information</Typography>
              <AddressInformationCard control={control} errors={errors} embedded />
            </Stack>
          </Stack>
        </CardContent>
      </Card>
      <CreateFormActions
        cancelHref={paths.main.veterans.list}
        submitLabel="Create Veteran"
        isDirty={isDirty}
        entityType="veteran"
      />
    </form>
  );
}