'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';

import { formatFlightNameForDisplay } from '@/lib/flights';

export function CompleteFlightDialog({ open, flightName, completing, onClose, onConfirm }) {
  return (
    <Dialog open={open} onClose={() => !completing && onClose()}>
      <DialogTitle>Complete Flight</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ pt: 1 }}>
          Mark <strong>{formatFlightNameForDisplay(flightName)}</strong> as completed?
          All people with Active status on this flight will become Flown, and the flight
          will be marked completed.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={completing}>
          Cancel
        </Button>
        <Button variant="contained" onClick={onConfirm} disabled={completing}>
          {completing ? 'Completing…' : 'Complete Flight'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
