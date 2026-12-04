'use client';

import * as React from 'react';

import { Hero } from '@/components/main/overview/hero';
import { HomeDashboard } from '@/components/main/overview/home-dashboard';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';

export function HomePageView() {
  const { can } = usePermissions();

  if (can(PERMISSIONS.RECORDS_READ)) {
    return <HomeDashboard />;
  }

  return <Hero />;
}