'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';

import { config } from '@/config';
import { paths } from '@/paths';
import { DetailBreadcrumb } from '@/components/main/shared/detail-breadcrumb';
import { GuardianEditForm } from '@/components/main/guardian/guardian-edit-form';
import { formatPersonDisplayName } from '@/lib/person-display-name';
import { api } from '@/lib/api';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';

export default function Page() {
  const searchParams = useSearchParams();
  const guardianId = searchParams.get('id');
  
  const [guardian, setGuardian] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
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
    const fetchGuardian = async () => {
      try {
        setLoading(true);
        const data = await api.getGuardian(guardianId);
        setGuardian(data);
      } catch (err) {
        console.error('Failed to fetch guardian details:', err);
        setError('Failed to load guardian details. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    if (guardianId) {
      fetchGuardian();
    } else {
      setError('No guardian ID provided');
      setLoading(false);
    }
  }, [guardianId]);

  React.useEffect(() => {
    document.title = `Guardian Details | ${config.site.name}`;
  }, []);

  return (
    <Box
      component="main"
      sx={{
        flexGrow: 1,
        py: 1
      }}
    >
      <Box
        sx={{
          px: { xs: 3, lg: 4 }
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
          
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
          
          {!loading && !error && guardian && (
            <GuardianEditForm 
              guardian={guardian} 
              onNavigationReady={handleNavigationReady}
              onNavigate={handleGoBack}
            />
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