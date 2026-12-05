'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { FlightsListView } from '@/components/main/flight/flights-list-view';
import { listPageContentSx } from '@/components/main/layout/list-page-layout';
import { usePermissions } from '@/hooks/use-permissions';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { paths } from '@/paths';

export default function Page() {
  const { can } = usePermissions();
  const canManageFlights = can(PERMISSIONS.FLIGHTS_MANAGE);

  return (
    <Box sx={listPageContentSx}>
      <Stack spacing={2}>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h4">Flights</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">
              Upcoming flights first. Switch to Past to browse history.
            </Typography>
          </Box>
          {canManageFlights ? (
            <Button
              component={RouterLink}
              href={paths.main.flights.create}
              variant="contained"
              aria-label="Create Flight"
              sx={{ flexShrink: 0, minHeight: { xs: 44, md: 40 } }}
            >
              <Box component="span" aria-hidden sx={{ display: { xs: 'inline', sm: 'none' } }}>
                + Create
              </Box>
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                Create Flight
              </Box>
            </Button>
          ) : null}
        </Stack>
        <FlightsListView />
      </Stack>
    </Box>
  );
}