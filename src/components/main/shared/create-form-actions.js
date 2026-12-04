'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';

export function CreateFormActions({
  cancelHref,
  submitLabel,
  isSubmitting = false,
  isDirty,
  entityType = 'record',
}) {
  // Cancel uses RouterLink; useUnsavedChanges listens for dirty in-app link clicks on the document,
  // so this hook does not need a real onNavigate callback for the create-form Cancel button.
  const { unsavedChangesDialogOpen, handleDiscardChanges, handleCloseDialog } = useUnsavedChanges({
    isDirty,
    onNavigate: () => {},
    entityType,
  });

  return (
    <>
      <Box
        data-testid="create-form-actions"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
          gap: 2,
          px: 2,
          py: 2,
          position: 'sticky',
          bottom: 0,
          pb: 'calc(16px + env(safe-area-inset-bottom))',
          zIndex: 1,
          bgcolor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Button
          color="secondary"
          component={RouterLink}
          href={cancelHref}
          sx={{
            '--Button-minHeight': { xs: '44px', md: '40px' },
            minHeight: '44px',
          }}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={isSubmitting}
          sx={{
            '--Button-minHeight': { xs: '44px', md: '40px' },
            minHeight: '44px',
          }}
        >
          {isSubmitting ? 'Creating...' : submitLabel}
        </Button>
      </Box>
      <UnsavedChangesDialog
        open={unsavedChangesDialogOpen}
        onClose={handleCloseDialog}
        onDiscard={handleDiscardChanges}
        entityType={entityType}
      />
    </>
  );
}