'use client';

import * as React from 'react';

import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { ListPageLayout } from '@/components/main/layout/list-page-layout';
import { WaitlistFutureStatusActivate } from '@/components/main/waitlist/waitlist-future-status-activate';
import { WaitlistView } from '@/components/main/waitlist/waitlist-view';

export function WaitlistPage() {
  const reloadRef = React.useRef(() => {});
  const { can } = usePermissions();
  const canManageFlights = can(PERMISSIONS.FLIGHTS_MANAGE);

  const handleReloadReady = React.useCallback((reload) => {
    reloadRef.current = reload;
  }, []);

  return (
    <ListPageLayout
      title="Waitlist"
      description="Veterans and guardians waiting for a seat, in waitlist order."
      headerActions={canManageFlights ? <WaitlistFutureStatusActivate onActivated={() => reloadRef.current()} /> : null}
    >
      <WaitlistView onReloadReady={handleReloadReady} />
    </ListPageLayout>
  );
}
