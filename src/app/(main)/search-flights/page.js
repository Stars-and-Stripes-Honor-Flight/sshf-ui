'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Button from '@mui/material/Button';

import { ListPageUserShell } from '@/components/main/layout/list-page-user-shell';
import { FlightsListView } from '@/components/main/flight/flights-list-view';
import { ListPageLayout } from '@/components/main/layout/list-page-layout';
import { usePermissions } from '@/hooks/use-permissions';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { paths } from '@/paths';

function SearchFlightsPageContent() {
  const { can } = usePermissions();
  const canManageFlights = can(PERMISSIONS.FLIGHTS_MANAGE);

  const headerActions = canManageFlights ? (
    <Button component={RouterLink} href={paths.main.flights.create} variant="contained">
      Create Flight
    </Button>
  ) : null;

  return (
    <ListPageLayout
      description="View all available flights and their details"
      headerActions={headerActions}
      title="Search Flights"
    >
      <FlightsListView />
    </ListPageLayout>
  );
}

export default function Page() {
  return (
    <ListPageUserShell>
      <SearchFlightsPageContent />
    </ListPageUserShell>
  );
}