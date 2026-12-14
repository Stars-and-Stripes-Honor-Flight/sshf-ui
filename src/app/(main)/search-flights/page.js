'use client';

import * as React from 'react';

import { FlightsListView } from '@/components/main/flight/flights-list-view';
import { ListPageCreateLink } from '@/components/main/layout/list-page-create-link';
import { ListPageLayout } from '@/components/main/layout/list-page-layout';
import { usePermissions } from '@/hooks/use-permissions';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { paths } from '@/paths';

export default function Page() {
  const { can } = usePermissions();
  const canManageFlights = can(PERMISSIONS.FLIGHTS_MANAGE);

  const headerActions = canManageFlights ? (
    <ListPageCreateLink href={paths.main.flights.create} label="New Flight" />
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