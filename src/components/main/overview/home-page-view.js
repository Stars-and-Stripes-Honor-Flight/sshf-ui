'use client';

import * as React from 'react';

import Stack from '@mui/material/Stack';

import { Hero } from '@/components/main/overview/hero';
import { HomeDashboard } from '@/components/main/overview/home-dashboard';
import { HomeSearch } from '@/components/main/overview/home-search';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';

export function HomePageView() {
  const { can } = usePermissions();

  if (can(PERMISSIONS.RECORDS_READ)) {
    return (
      <Stack spacing={2}>
        <HomeSearch />
        <HomeDashboard />
      </Stack>
    );
  }

  return <Hero />;
}