'use client';

import * as React from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { config } from '@/config';
import { DataExportPanel } from '@/components/main/settings/data-export-panel';

export default function Page() {
  React.useEffect(() => {
    document.title = `Data Export | ${config.site.name}`;
  }, []);

  return (
    <Stack spacing={4}>
      <div>
        <Typography variant="h4">Data Export</Typography>
      </div>
      <DataExportPanel />
    </Stack>
  );
}
