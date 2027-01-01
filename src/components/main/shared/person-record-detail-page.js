'use client';

import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { paths } from '@/paths';
import { recordLoadTitle } from '@/lib/api-error';
import { formatPersonDisplayName } from '@/lib/person-display-name';
import { AccessDenied } from '@/components/core/access-denied';
import { ErrorState } from '@/components/core/error-state';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';
import { DetailBreadcrumb } from '@/components/main/shared/detail-breadcrumb';

/**
 * Shared chrome for the veteran and guardian detail pages.
 * The form is `children`, shown only after a successful load.
 */
export function PersonRecordDetailPage({
  id,
  heading,
  entityLabel,
  record,
  loading,
  error,
  onRetry,
  handleGoBack,
  unsavedChangesDialogOpen,
  onDiscardChanges,
  onCloseDialog,
  entityType,
  children,
}) {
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
            {record ? (
              <DetailBreadcrumb
                segments={[
                  { label: 'Veterans & Guardians', href: paths.main.search.list },
                  { label: formatPersonDisplayName(record.name) },
                ]}
              />
            ) : null}
            <Typography sx={{ mt: record ? 1 : 0 }} variant="h4">
              {heading}
            </Typography>
          </div>

          {loading && (
            <Box display="flex" justifyContent="center" my={4}>
              <CircularProgress />
            </Box>
          )}

          {error?.status === 403 ? (
            <AccessDenied compact />
          ) : error ? (
            <ErrorState
              title={recordLoadTitle(error, entityLabel)}
              message={error.message}
              actionLabel="Retry"
              onAction={
                !id || error.status === 404 ? undefined : onRetry
              }
              actionDisabled={loading}
              secondaryActionLabel="Back"
              onSecondaryAction={handleGoBack}
            />
          ) : null}

          {!loading && !error && record ? children : null}

          <UnsavedChangesDialog
            open={unsavedChangesDialogOpen}
            onClose={onCloseDialog}
            onDiscard={onDiscardChanges}
            entityType={entityType}
          />
        </Stack>
      </Box>
    </Box>
  );
}
