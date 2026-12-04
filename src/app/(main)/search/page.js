'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';

import { ListPageUserShell } from '@/components/main/layout/list-page-user-shell';
import { ListPageLayout } from '@/components/main/layout/list-page-layout';
import { SearchPageView } from '@/components/main/search/search-page-view';
import { usePermissions } from '@/hooks/use-permissions';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { paths } from '@/paths';

function SearchPageContent() {
  const { can } = usePermissions();
  const canCreate = can(PERMISSIONS.RECORDS_WRITE);

  const headerActions = canCreate ? (
    <Stack direction="row" spacing={2}>
      <Button component={RouterLink} href={paths.main.veterans.create} variant="contained">
        New Veteran
      </Button>
      <Button component={RouterLink} href={paths.main.guardians.create} variant="contained">
        New Guardian
      </Button>
    </Stack>
  ) : null;

  return (
    <ListPageLayout headerActions={headerActions} title="Search Veterans & Guardians">
      <Card>
        <SearchPageView />
      </Card>
    </ListPageLayout>
  );
}

export default function Page() {
  return (
    <ListPageUserShell>
      <SearchPageContent />
    </ListPageUserShell>
  );
}