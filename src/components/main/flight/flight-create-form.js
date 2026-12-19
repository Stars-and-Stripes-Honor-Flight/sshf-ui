'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { paths } from '@/paths';
import { flightCreateFormDefaultValues, flightCreateFormSchema } from '@/schemas/flight-create-form';
import { logger } from '@/lib/default-logger';
import { toast } from '@/components/core/toaster';
import { api } from '@/lib/api';
import { refreshFlights } from '@/lib/flights';
import { CreateFormActions } from '@/components/main/shared/create-form-actions';
import { FormTextField } from '@/components/main/shared/form-text-field';

export function FlightCreateForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: flightCreateFormDefaultValues,
    resolver: zodResolver(flightCreateFormSchema),
    mode: 'onChange',
  });

  const onSubmit = React.useCallback(
    async (data) => {
      setIsSubmitting(true);
      try {
        const flightName = data.name.startsWith('SSHF-') ? data.name : `SSHF-${data.name}`;

        await api.createFlight({
          type: 'Flight',
          name: flightName,
          flight_date: data.flight_date,
          capacity: data.capacity,
          completed: false,
        });

        toast.success('Flight created successfully');
        await refreshFlights();
        router.push(paths.main.search.flights);
      } catch (err) {
        logger.error(err);
        toast.error(err?.message || 'Failed to create flight');
      } finally {
        setIsSubmitting(false);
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
              <Typography variant="h6">Flight Information</Typography>
              <Grid container spacing={2}>
                <FormTextField
                  control={control}
                  name="name"
                  label="Flight Name"
                  error={errors.name}
                  required
                  placeholder="e.g., SSHF-Nov2024"
                  gridProps={{ size: { xs: 12, md: 12 } }}
                />
                <FormTextField
                  control={control}
                  name="flight_date"
                  label="Flight Date"
                  error={errors.flight_date}
                  required
                  type="date"
                  inputProps={{
                    min: new Date().toISOString().split('T')[0],
                  }}
                  gridProps={{ size: { xs: 12, md: 6 } }}
                />
                <FormTextField
                  control={control}
                  name="capacity"
                  label="Capacity"
                  error={errors.capacity}
                  required
                  type="number"
                  inputProps={{
                    min: 1,
                    max: 1000,
                    step: 1,
                  }}
                  gridProps={{ size: { xs: 12, md: 6 } }}
                />
              </Grid>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
      <CreateFormActions
        cancelHref={paths.main.search.flights}
        submitLabel="Create Flight"
        isSubmitting={isSubmitting}
        isDirty={isDirty}
        entityType="flight"
      />
    </form>
  );
}