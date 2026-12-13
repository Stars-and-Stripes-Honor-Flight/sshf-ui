'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Button from '@mui/material/Button';

import { FlightsListView } from '@/components/main/flight/flights-list-view';
import { ListPageLayout } from '@/components/main/layout/list-page-layout';
import { usePermissions } from '@/hooks/use-permissions';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { paths } from '@/paths';

export default function Page() {
  const { can } = usePermissions();
  const canManageFlights = can(PERMISSIONS.FLIGHTS_MANAGE);

  const headerActions = canManageFlights ? (
    <Button component={RouterLink} href={paths.main.flights.create} variant="contained">
      New Flight
    </Button>
  ) : null;

  return (
    <ListPageLayout
      description="Active flights first. Switch to Past to browse history."
      headerActions={headerActions}
      title="Flights"
    >
      <FlightsListView />
    </ListPageLayout>
  );
}