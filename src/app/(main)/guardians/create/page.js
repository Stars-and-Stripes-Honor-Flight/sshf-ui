import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ArrowLeft as ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';

import { config } from '@/config';
import { paths } from '@/paths';
import { RouterTextLink } from '@/components/core/router-link';
import { GuardianCreateForm } from '@/components/main/guardian/guardian-create-form';

export const metadata = { title: `Create | Guardians | Dashboard | ${config.site.name}` };

export default function Page() {
  return (
    <Box
      sx={{
        maxWidth: 'var(--Content-maxWidth)',
        m: 'var(--Content-margin)',
        p: 'var(--Content-padding)',
        width: 'var(--Content-width)',
      }}
    >
      <Stack spacing={4}>
        <Stack spacing={3}>
          <div>
            <RouterTextLink
              color="text.primary"
              href={paths.main.guardians.list}
              sx={{ alignItems: 'center', display: 'inline-flex', gap: 1 }}
              variant="subtitle2"
            >
              <ArrowLeftIcon fontSize="var(--icon-fontSize-md)" />
              Guardians
            </RouterTextLink>
          </div>
          <div>
            <Typography variant="h4">Create Guardian</Typography>
          </div>
        </Stack>
        <GuardianCreateForm />
      </Stack>
    </Box>
  );
}
