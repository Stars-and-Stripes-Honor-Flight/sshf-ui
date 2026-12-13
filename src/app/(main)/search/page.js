'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';

import { ListPageCreateLink } from '@/components/main/layout/list-page-create-link';
import { ListPageLayout } from '@/components/main/layout/list-page-layout';
import { SearchPageView } from '@/components/main/search/search-page-view';
import { usePermissions } from '@/hooks/use-permissions';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { paths } from '@/paths';

export default function Page() {
  const { can } = usePermissions();
  const canCreate = can(PERMISSIONS.RECORDS_WRITE);

  const headerActions = canCreate ? (
    <Stack direction="row" spacing={2}>
      <ListPageCreateLink href={paths.main.veterans.create} label="New Veteran" />
      <ListPageCreateLink href={paths.main.guardians.create} label="New Guardian" />
    </Stack>
  ) : null;

  return (
    <ListPageLayout
      headerActions={headerActions}
      title="Search Veterans & Guardians"
      description="Search by last name or phone"
    >
      <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper', overflow: 'visible', minWidth: 0 }}>
        <SearchPageView />
      </Box>
    </ListPageLayout>
  );
}