'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';

export function ReviewUnsavedCorrectionsDialog({
  open,
  onClose,
  onSaveAndContinue,
  onDiscard,
  busy = false,
}) {
  const titleId = 'review-unsaved-corrections-dialog-title';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby={titleId}
    >
      <DialogTitle id={titleId}>Unsaved corrections</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body1">
          You have unsaved corrections. Choose whether to save them before changing status, discard them,
          or cancel.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1, p: 2 }}>
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button onClick={onDiscard} color="inherit" disabled={busy}>
          Discard corrections
        </Button>
        <Button onClick={onSaveAndContinue} variant="contained" disabled={busy}>
          Save corrections &amp; set status
        </Button>
      </DialogActions>
    </Dialog>
  );
}