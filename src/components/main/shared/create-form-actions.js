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
  const { unsavedChangesDialogOpen, handleDiscardChanges, handleCloseDialog } = useUnsavedChanges({
    isDirty,
    onNavigate: () => {},
    entityType,
  });

  return (
    <>
      <style>{`.sshf-create-form-actions{position:sticky;bottom:0;}`}</style>
      <Box
        className="sshf-create-form-actions"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
          gap: 2,
          px: 2,
          py: 2,
          position: 'sticky',
          bottom: 0,
          zIndex: 1,
          bgcolor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Button color="secondary" component={RouterLink} href={cancelHref}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={isSubmitting}>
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