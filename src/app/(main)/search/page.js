'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';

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
      <Button component={RouterLink} href={paths.main.veterans.create} variant="contained">
        + New Veteran
      </Button>
      <Button component={RouterLink} href={paths.main.guardians.create} variant="contained">
        + New Guardian
      </Button>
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