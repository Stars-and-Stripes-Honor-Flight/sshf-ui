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
import { guardianCreateSchema } from '@/schemas/guardian';
import { AddressInformationCard } from '@/components/main/shared/address-information-card';
import { CreateFormActions } from '@/components/main/shared/create-form-actions';
import { FormSelectField } from '@/components/main/shared/form-select-field';
import { FormTextField } from '@/components/main/shared/form-text-field';
import { NameFields } from '@/components/main/shared/name-fields';
import { formatBirthDateLabelWithAge } from '@/lib/birth-date-age';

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
  birth_date: '',
  gender: 'M',
};

export function GuardianCreateForm() {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({ defaultValues, resolver: zodResolver(guardianCreateSchema) });

  const birthDate = useWatch({ control, name: 'birth_date' });
  const birthDateLabel = formatBirthDateLabelWithAge('Birth Date', birthDate);

  const onSubmit = React.useCallback(
    async (data) => {
      try {
        const created = await api.createGuardian({ ...data, type: 'Guardian' });
        toast.success('Guardian created');
        router.push(created?._id ? paths.main.guardians.details(created._id) : paths.main.guardians.list);
      } catch (err) {
        logger.error(err);
        toast.error('Failed to create guardian: ' + (err.message || 'Unknown error'));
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
        cancelHref={paths.main.guardians.list}
        submitLabel="Create Guardian"
        isDirty={isDirty}
        entityType="guardian"
      />
    </form>
  );
}