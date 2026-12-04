'use client';

import * as React from 'react';

import { Hero } from '@/components/main/overview/hero';
import { HomeDashboardShell } from '@/components/main/overview/home-dashboard';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { paths } from '@/paths';

export function HomePageView() {
  const { can } = usePermissions();

  const onWaitlistNavigate = React.useCallback(() => {
    window.location.assign(paths.main.waitlist.list);
  }, []);

  const onFlightNavigate = React.useCallback((flightId) => {
    window.location.assign(paths.main.flights.details(flightId));
  }, []);

  if (can(PERMISSIONS.RECORDS_READ)) {
    return (
      <HomeDashboardShell
        onWaitlistNavigate={onWaitlistNavigate}
        onFlightNavigate={onFlightNavigate}
      />
    );
  }

  return <Hero />;
}