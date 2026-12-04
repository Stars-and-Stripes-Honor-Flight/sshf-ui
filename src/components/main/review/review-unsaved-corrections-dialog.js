'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';

const DIALOG_BUTTON_SX = { minHeight: { xs: 44, sm: 36 } };

export function ReviewUnsavedCorrectionsDialog({
  open,
  onClose,
  onSaveAndContinue,
  onDiscard,
  busy = false,
  disableRestoreFocus = false,
  onExited,
}) {
  const titleId = 'review-unsaved-corrections-dialog-title';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      disableRestoreFocus={disableRestoreFocus}
      aria-labelledby={titleId}
      slotProps={{
        transition: {
          onExited,
        },
      }}
    >
      <DialogTitle id={titleId}>Unsaved corrections</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body1">
          You have unsaved corrections. Choose whether to save them before changing status, discard them,
          or cancel.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1, p: 2 }}>
        <Button onClick={onClose} disabled={busy} sx={DIALOG_BUTTON_SX}>
          Cancel
        </Button>
        <Button onClick={onDiscard} color="inherit" disabled={busy} sx={DIALOG_BUTTON_SX}>
          Discard corrections
        </Button>
        <Button onClick={onSaveAndContinue} variant="contained" disabled={busy} sx={DIALOG_BUTTON_SX}>
          Save corrections &amp; set status
        </Button>
      </DialogActions>
    </Dialog>
  );
}