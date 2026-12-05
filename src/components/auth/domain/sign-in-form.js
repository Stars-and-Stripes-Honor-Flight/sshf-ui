'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Controller, useForm } from 'react-hook-form';
import { z as zod } from 'zod';

import { paths } from '@/paths';
import { authClient } from '@/lib/auth/domain/client';
import { getEnvironmentBanner } from '@/lib/environment';
import { useUser } from '@/hooks/use-user';
import { AuthProgress } from '@/components/auth/auth-progress';
import { DynamicLogo } from '@/components/core/logo';
import { toast } from '@/components/core/toaster';

const oAuthProviders = [
  { id: 'google', name: 'Google', logo: '/assets/logo-google.svg' }
];

export function SignInForm() {
  const router = useRouter();
  const { checkSession } = useUser();
  const [isPending, setIsPending] = React.useState(false);
  const [environmentBanner, setEnvironmentBanner] = React.useState(null);

  // Banner shows for any non-production NEXT_PUBLIC_ENVIRONMENT.
  // Only check on client side to avoid hydration mismatches.
  React.useEffect(() => {
    setEnvironmentBanner(getEnvironmentBanner());
  }, []);

  const onAuth = React.useCallback(async (providerId) => {
    setIsPending(true);

    try {
      const { error, data } = await authClient.signInWithOAuth({ provider: providerId });

      if (error) {
        toast.error(error);
        return;
      }

      if (!data) {
        toast.error('Authentication failed');
        return;
      }

      // Successfully authenticated - refresh the session
      await checkSession?.();
      
      // Redirect to the main application
      router.push(paths.main.search.list);
      
    } catch (error) {
      toast.error('Authentication failed');
    } finally {
      setIsPending(false);
    }
  }, [checkSession, router]);

  if (isPending) {
    return <AuthProgress message="Signing you in…" />;
  }

  return (
    <Stack spacing={{ xs: 2.5, lg: 3 }}>
      <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
        <DynamicLogo colorDark="light" colorLight="dark" emblem height={120} width={120} />
      </Box>
      {environmentBanner?.show && (
        <Box
          sx={{
            alignItems: 'center',
            backgroundColor: '#ffe587',
            borderRadius: { xs: 0, lg: 1 },
            color: '#5d3b00',
            display: 'flex',
            fontSize: '0.72rem',
            fontWeight: 700,
            justifyContent: 'center',
            left: { xs: 0, lg: 'auto' },
            letterSpacing: '0.08em',
            minHeight: { xs: 24, lg: 'auto' },
            position: { xs: 'fixed', lg: 'static' },
            px: 2,
            py: { xs: 0.25, lg: 1 },
            right: { xs: 0, lg: 'auto' },
            textAlign: 'center',
            textTransform: 'uppercase',
            top: { xs: 0, lg: 'auto' },
            zIndex: { xs: 2, lg: 'auto' },
          }}
        >
          🧪 {environmentBanner.label}
        </Box>
      )}
      <Stack spacing={1.5}>
        <Typography component="h2" sx={{ fontSize: { xs: '1.5rem', lg: '2.25rem' }, fontWeight: 750, lineHeight: 1.15 }}>
          Welcome back
        </Typography>
        <Typography color="text.secondary" sx={{ fontSize: { xs: '1.1rem', lg: '1.2rem' }, lineHeight: 1.5 }}>
          Sign in with your SSHF Google account to manage veterans, guardians, and flights.
        </Typography>
      </Stack>
      <Stack spacing={3}>
        <Stack spacing={2}>
          {oAuthProviders.map((provider) => (
            <Button
              color="primary"
              startIcon={
                <Box alt="" component="img" height={24} src={provider.logo} width={24} />
              }
              key={provider.id}
              onClick={() => {
                onAuth(provider.id).catch(() => {
                  toast.error('Authentication failed');
                });
              }}
              variant="contained"
              size="large"
              sx={{
                color: '#ffffff',
                fontSize: '1.05rem',
                py: 1.75,
                '&:hover': { color: '#ffffff' },
              }}
            >
              Continue with {provider.name}
            </Button>
          ))}
        </Stack>
        <Divider>
          <Typography color="text.secondary" variant="body2">
            Not a volunteer?
          </Typography>
        </Divider>
        <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5}>
          <Button
            variant="outlined"
            color="secondary"
            href="https://www.starsandstripeshonorflight.org/veteran-application/"
            target="_blank"
            rel="noopener noreferrer"
            sx={{ flex: 1, py: 1.5 }}
          >
            Veteran Application
          </Button>
          <Button
            variant="outlined"
            color="secondary"
            href="https://www.starsandstripeshonorflight.org/"
            target="_blank"
            rel="noopener noreferrer"
            sx={{ flex: 1, py: 1.5 }}
          >
            Visit Main Website
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}
