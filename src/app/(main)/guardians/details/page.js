'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { config } from '@/config';
import { paths } from '@/paths';
import { api } from '@/lib/api';
import { recordLoadMessage, recordLoadTitle } from '@/lib/api-error';
import { formatPersonDisplayName } from '@/lib/person-display-name';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { ErrorState } from '@/components/core/error-state';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';
import { GuardianEditForm } from '@/components/main/guardian/guardian-edit-form';
import { DetailBreadcrumb } from '@/components/main/shared/detail-breadcrumb';

export default function Page() {
  const searchParams = useSearchParams();
  const guardianId = searchParams.get('id');

  const [guardian, setGuardian] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [retryKey, setRetryKey] = React.useState(0);
  const [isDirty, setIsDirty] = React.useState(false);

  // Use shared navigation back hook
  const baseHandleGoBack = useNavigationBack();

  // Use unsaved changes hook for page-level navigation
  const {
    handleNavigation: handleGoBack,
    unsavedChangesDialogOpen,
    handleDiscardChanges,
    handleCloseDialog,
    entityType,
    setDirtyImmediate,
  } = useUnsavedChanges({
    isDirty,
    onNavigate: baseHandleGoBack,
    entityType: 'guardian',
  });

  // Handle form navigation ready callback
  const handleNavigationReady = React.useCallback(
    ({ isDirty: formIsDirty }) => {
      setDirtyImmediate(formIsDirty);
      setIsDirty(formIsDirty);
    },
    [setDirtyImmediate]
  );

  React.useEffect(() => {
    let ignore = false;

    if (!guardianId) {
      setError({ message: 'No guardian ID provided' });
      setLoading(false);
      return undefined;
    }

    const fetchGuardian = async () => {
      try {
        setLoading(true);
        const data = await api.getGuardian(guardianId);
        if (ignore) {
          return;
        }
        setError(null);
        setGuardian(data);
      } catch (err) {
        if (ignore) {
          return;
        }
        console.error('Failed to fetch guardian details:', err);
        setError({
          status: err?.status,
          message: recordLoadMessage(err, 'guardian'),
        });
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchGuardian();
    return () => {
      ignore = true;
    };
  }, [guardianId, retryKey]);

  React.useEffect(() => {
    document.title = `Guardian Details | ${config.site.name}`;
  }, []);

  return (
    <Box
      component="main"
      sx={{
        flexGrow: 1,
        py: 1,
      }}
    >
      <Box
        sx={{
          px: { xs: 3, lg: 4 },
        }}
      >
        <Stack spacing={3}>
          <div>
            {guardian ? (
              <DetailBreadcrumb
                segments={[
                  { label: 'Veterans & Guardians', href: paths.main.search.list },
                  { label: formatPersonDisplayName(guardian.name) },
                ]}
              />
            ) : null}
            <Typography sx={{ mt: guardian ? 1 : 0 }} variant="h4">
              Guardian Details
            </Typography>
          </div>

          {loading && (
            <Box display="flex" justifyContent="center" my={4}>
              <CircularProgress />
            </Box>
          )}

          {error ? (
            <ErrorState
              title={recordLoadTitle(error, 'guardian')}
              message={error.message}
              actionLabel="Retry"
              onAction={
                !guardianId || error.status === 403 || error.status === 404
                  ? undefined
                  : () => setRetryKey((key) => key + 1)
              }
              actionDisabled={loading}
              secondaryActionLabel="Back"
              onSecondaryAction={handleGoBack}
            />
          ) : null}

          {!loading && !error && guardian && (
            <GuardianEditForm guardian={guardian} onNavigationReady={handleNavigationReady} onNavigate={handleGoBack} />
          )}

          <UnsavedChangesDialog
            open={unsavedChangesDialogOpen}
            onClose={handleCloseDialog}
            onDiscard={handleDiscardChanges}
            entityType={entityType}
          />
        </Stack>
      </Box>
    </Box>
  );
}
