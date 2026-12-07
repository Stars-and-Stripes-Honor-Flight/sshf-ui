'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const DIALOG_BUTTON_SX = { minHeight: { xs: 44, sm: 36 } };

function formatApplicantType(type) {
  return type === 'GuardianApp' ? 'Guardian' : 'Veteran';
}

export function ReviewApplicationStatusDialog({
  open,
  variant,
  applicantName,
  applicationType,
  statusNote = '',
  statusNoteFieldId,
  rejectReasonErrorId = 'review-reject-reason-error',
  possibleMatches = [],
  possibleMatchesLoading = false,
  acceptedAsRev,
  isDirty = false,
  missingFollowUpFields = [],
  onClose,
  onConfirm,
  confirmDisabled = false,
  busy = false,
}) {
  const titles = {
    accept: 'Accept into logistics',
    resync: 'Re-sync to logistics',
    reject: 'Reject',
    trash: 'Trash',
  };
  const title = titles[variant] || 'Confirm';

  const confirmLabels = {
    accept: 'Accept into logistics',
    resync: 'Re-sync',
    reject: 'Reject',
    trash: 'Trash',
  };
  const confirmLabel = confirmLabels[variant] || 'Confirm';

  const rejectNoteMissing = variant === 'reject' && !String(statusNote || '').trim();

  const titleId = 'review-application-status-dialog-title';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby={titleId}
    >
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="body1">
            <strong>{applicantName}</strong> ({formatApplicantType(applicationType)})
          </Typography>

          {variant === 'trash' ? (
            <Typography variant="body2" color="text.secondary">
              Trash hides the application from the queue. You can still find it later with filters.
            </Typography>
          ) : null}

          {variant === 'resync' ? (
            <Typography variant="body2" color="warning.main">
              This will overwrite logistics fields for the existing record
              {acceptedAsRev ? ` (last accept rev: ${acceptedAsRev}).` : '.'}
            </Typography>
          ) : null}

          {(variant === 'accept' || variant === 'resync') && isDirty ? (
            <Typography variant="body2" color="warning.main">
              Unsaved corrections will be saved to the application before accepting into logistics.
            </Typography>
          ) : null}

          {(variant === 'accept' || variant === 'resync') && possibleMatchesLoading ? (
            <Typography variant="body2" color="text.secondary">
              Checking for possible duplicates…
            </Typography>
          ) : null}

          {(variant === 'accept' || variant === 'resync') && missingFollowUpFields.length > 0 ? (
            <Typography variant="body2" color="warning.main">
              Missing follow-up fields: {missingFollowUpFields.join(', ')}. Logistics will still be updated,
              but you may want to collect this information first.
            </Typography>
          ) : null}

          {statusNote ? (
            <Typography variant="body2">
              Status note: <em>{statusNote}</em>
            </Typography>
          ) : null}

          {variant === 'reject' && rejectNoteMissing ? (
            <Typography id={rejectReasonErrorId} role="alert" variant="body2" color="error">
              A reason is required. Enter a status note before rejecting.
            </Typography>
          ) : null}

          {possibleMatches.length > 0 && (variant === 'accept' || variant === 'resync') ? (
            <Typography variant="body2" color="warning.main">
              Possible duplicate:{' '}
              {possibleMatches.map((match) => match.name).filter(Boolean).join(', ')}
            </Typography>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={busy} sx={DIALOG_BUTTON_SX}>
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          variant="contained"
          color={variant === 'trash' || variant === 'reject' ? 'error' : variant === 'accept' || variant === 'resync' ? 'success' : 'primary'}
          disabled={busy || confirmDisabled || rejectNoteMissing}
          sx={DIALOG_BUTTON_SX}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}