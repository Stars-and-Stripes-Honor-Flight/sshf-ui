'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { Warning as WarningIcon } from '@phosphor-icons/react/dist/ssr/Warning';

import { GRID_DARK_ACCENT } from '@/components/core/grid/grid-accent';
import { GRID_TOUCH_TARGET_SX } from '@/components/core/grid/grid-touch-targets';

const WARNING_ICON_LIGHT = '#b45309';

function dialogPaperSx(theme) {
  return {
    width: '100%',
    maxWidth: { xs: 390, sm: 480 },
    mx: { xs: 2, sm: 'auto' },
    ...theme.applyStyles('dark', {
      bgcolor: 'var(--mui-palette-background-paper)',
    }),
  };
}

function cancelButtonSx(theme) {
  return {
    ...GRID_TOUCH_TARGET_SX(theme),
    color: theme.vars?.palette?.text?.primary ?? theme.palette.text.primary,
    ...theme.applyStyles('dark', {
      color: GRID_DARK_ACCENT,
    }),
  };
}

function continueButtonSx(theme) {
  return {
    ...GRID_TOUCH_TARGET_SX(theme),
    ...theme.applyStyles('dark', {
      bgcolor: GRID_DARK_ACCENT,
      '&:hover': { bgcolor: GRID_DARK_ACCENT },
    }),
  };
}

export function FlightLoadCapacityWarningDialog({
  open,
  veteranCount,
  remainingCapacity,
  busy = false,
  onCancel,
  onContinue,
}) {
  const titleId = React.useId();
  const descriptionId = React.useId();

  return (
    <Dialog
      open={open}
      onClose={() => !busy && onCancel()}
      fullWidth
      maxWidth="xs"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      slotProps={{
        paper: {
          sx: dialogPaperSx,
        },
      }}
    >
      <DialogTitle id={titleId}>Large waitlist load</DialogTitle>
      <DialogContent>
        <Typography id={descriptionId} variant="body2" sx={{ pt: 0.5 }}>
          You are about to add <strong>{veteranCount}</strong> veteran{veteranCount === 1 ? '' : 's'} from the waitlist,
          but only <strong>{remainingCapacity}</strong> open seat{remainingCapacity === 1 ? '' : 's'} remain on this
          flight.
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Each veteran is usually paired with a guardian, so the flight may exceed capacity once guardians are assigned.
          You can continue if you intend to overload this flight.
        </Typography>
        <Alert
          severity="warning"
          icon={<WarningIcon size={20} aria-hidden />}
          sx={(theme) => ({
            mt: 2,
            '& .MuiAlert-icon': { color: WARNING_ICON_LIGHT },
            ...theme.applyStyles('dark', {
              '& .MuiAlert-icon': { color: 'var(--mui-palette-warning-light)' },
            }),
          })}
        >
          This load uses more than half of the remaining open seats.
        </Alert>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1, flexWrap: 'wrap' }}>
        <Button type="button" onClick={onCancel} disabled={busy} sx={cancelButtonSx}>
          Cancel
        </Button>
        <Button type="button" variant="contained" color="warning" onClick={onContinue} disabled={busy} sx={continueButtonSx}>
          {busy ? 'Adding…' : 'Continue anyway'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}