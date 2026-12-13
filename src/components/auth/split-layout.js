import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Image from 'next/image';

import { DynamicLogo } from '@/components/core/logo';

const serviceBranches = [
  { name: 'Air Force', src: '/assets/AirForce.png' },
  { name: 'Army', src: '/assets/Army.png' },
  { name: 'Coast Guard', src: '/assets/CoastGuard.png' },
  { name: 'Marines', src: '/assets/Marines.png' },
  { name: 'Navy', src: '/assets/Navy.png' },
];

export function SplitLayout({ children }) {
  return (
    <Box
      data-testid="split-layout"
      sx={{
        display: 'grid',
        gridTemplateAreas: { xs: '"hero" "login"', lg: '"login hero"' },
        gridTemplateColumns: { xs: '1fr', lg: '44% 56%' },
        gridTemplateRows: { xs: '294px auto', lg: 'minmax(100vh, auto)' },
        minHeight: '100vh',
        position: 'relative',
        bgcolor: 'background.paper',
        color: 'text.primary',
      }}
    >
      <Box
        component="aside"
        aria-label="Stars and Stripes Honor Flight"
        sx={{
          alignItems: { xs: 'flex-start', lg: 'center' },
          backgroundColor: '#1b447d',
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0, rgba(255,255,255,0.035) 40px, rgba(0,20,48,0.12) 40px, rgba(0,20,48,0.12) 80px), linear-gradient(110deg, #285590 0%, #12315d 100%)',
          display: 'flex',
          gridArea: 'hero',
          justifyContent: 'center',
          marginTop: { xs: '24px', lg: 0 },
          minHeight: { xs: '270px', lg: '100vh' },
          overflow: 'hidden',
          px: 3,
          py: { xs: 0, lg: 3 },
        }}
      >
        <Stack
          alignItems="center"
          justifyContent={{ xs: 'flex-start', lg: 'center' }}
          spacing={{ xs: 0, lg: 4 }}
          sx={{ pt: { xs: '32px', lg: 0 }, textAlign: 'center' }}
        >
          <Box sx={{ display: { xs: 'block', lg: 'none' } }}>
            <DynamicLogo colorDark="light" colorLight="dark" emblem height={112} width={112} />
          </Box>
          <Stack alignItems="center" spacing={{ xs: 0.5, lg: 1.5 }}>
            <Typography
              sx={{
                color: 'rgba(255,255,255,0.72)',
                fontSize: { xs: '0.8rem', lg: '0.95rem' },
                fontWeight: 700,
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
              }}
            >
              Honoring all who served
            </Typography>
            <Typography
              component="h1"
              sx={{ color: 'common.white', display: { xs: 'block', lg: 'none' }, fontSize: '1.4rem', fontWeight: 700, lineHeight: 1.15 }}
            >
              Stars and Stripes Honor Flight
            </Typography>
            <Typography
              component="h1"
              sx={{ color: 'common.white', display: { xs: 'none', lg: 'block' }, fontSize: '2rem', fontWeight: 700 }}
            >
              Serving those who served
            </Typography>
          </Stack>
          <Stack
            direction="row"
            spacing={{ xs: 1, lg: 2 }}
            sx={{ display: { xs: 'none', lg: 'flex' }, alignItems: 'center', justifyContent: 'center' }}
          >
            {serviceBranches.map(({ name, src }) => (
              <Image key={name} alt={`${name} Logo`} height={112} width={112} src={src} />
            ))}
          </Stack>
        </Stack>
      </Box>
      <Box
        component="main"
        sx={{
          bgcolor: 'background.paper',
          display: 'flex',
          flexDirection: 'column',
          gridArea: 'login',
          minHeight: { xs: 'auto', lg: '100vh' },
          px: { xs: 2, lg: '12%' },
          pb: { xs: 3, lg: 2 },
        }}
      >
        <Box
          sx={{
            bgcolor: 'background.paper',
            borderRadius: { xs: 3, lg: 0 },
            boxShadow: { xs: 8, lg: 'none' },
            maxWidth: '650px',
            mx: 'auto',
            mt: { xs: '-52px', lg: 'auto' },
            p: { xs: 3, lg: 0 },
            position: 'relative',
            width: '100%',
            zIndex: 1,
          }}
        >
          {children}
        </Box>
        <Box
          component="footer"
          sx={{
            color: 'text.secondary',
            fontSize: '0.875rem',
            mt: { xs: 'auto', lg: 'auto' },
            pt: { xs: 18, lg: 4 },
            textAlign: 'center',
          }}
        >
          © {new Date().getFullYear()} Stars and Stripes Honor Flight, Inc.
        </Box>
      </Box>
    </Box>
  );
}
