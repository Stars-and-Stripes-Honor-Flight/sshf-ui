import * as React from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { config } from '@/config';
import { paths } from '@/paths';
import { RouterButton } from '@/components/core/router-link';

export const metadata = { title: `Internal server error | Errors | ${config.site.name}` };

export default function Page() {
  return (
    <Box
      component="main"
      sx={{
        alignItems: 'center',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        minHeight: '100%',
        py: '64px',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={6}>
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Box
              alt="Internal server error"
              component="img"
              src="/assets/error.svg"
              sx={{ height: 'auto', maxWidth: '100%', width: '200px' }}
            />
          </Box>
          <Stack spacing={1} sx={{ textAlign: 'center' }}>
            <Typography variant="h4">500: Something went wrong</Typography>
            <Typography color="text.secondary">
              We couldn&apos;t complete that request. Please try again or return to Search.
            </Typography>
          </Stack>
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <RouterButton href={paths.main.search.list} variant="contained">
              Back to Search
            </RouterButton>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
