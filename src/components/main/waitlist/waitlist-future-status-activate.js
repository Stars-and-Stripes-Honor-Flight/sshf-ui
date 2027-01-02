'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { Info as InfoIcon } from '@phosphor-icons/react/dist/ssr/Info';
import { Lightning as LightningIcon } from '@phosphor-icons/react/dist/ssr/Lightning';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { api } from '@/lib/api';
import { toastActivateFutureStatusResult } from '@/lib/flight-status-bulk-toast';
import { DialogActionBar, DialogActionHelper } from '@/components/core/dialog-action-bar';
import { GRID_DARK_ACCENT } from '@/components/core/grid/grid-accent';
import { GRID_TOUCH_TARGET_SX } from '@/components/core/grid/grid-touch-targets';
import { controls } from '@/styles/theme/controls';
import { toast } from '@/components/core/toaster';

const FUTURE_STATUSES = ['Future-Spring', 'Future-Fall', 'Future-PostRestriction'];

function cancelButtonSx(theme) {
  return {
    ...GRID_TOUCH_TARGET_SX(theme),
    color: theme.palette.text.primary,
    ...theme.applyStyles('dark', {
      color: GRID_DARK_ACCENT,
    }),
  };
}

function futureStatusFieldSx(theme) {
  const size = theme.controls ?? controls;
  return {
    mt: theme.spacing(2),
    '& .MuiInputBase-root': {
      minHeight: { xs: size.heightMobile, md: size.height },
      height: { xs: size.heightMobile, md: size.height },
      '--Input-minHeight': { xs: size.heightMobile, md: size.height },
      fontSize: size.fontSize,
    },
    '& .MuiInputBase-input, & .MuiSelect-select': {
      fontSize: size.fontSize,
    },
    ...theme.applyStyles('dark', {
      '& .MuiInputLabel-root.Mui-focused, & .MuiInputLabel-root.MuiFormLabel-filled': {
        color: GRID_DARK_ACCENT,
      },
      '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
        borderColor: GRID_DARK_ACCENT,
      },
    }),
  };
}

export function WaitlistFutureStatusActivate({ onActivated }) {
  const [futureStatus, setFutureStatus] = React.useState('');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [activating, setActivating] = React.useState(false);
  const titleId = React.useId();
  const activateHelpId = React.useId();
  const activateDisabled = !futureStatus || activating;

  const closeDialog = () => {
    if (activating) {
      return;
    }
    setDialogOpen(false);
  };

  const openDialog = () => {
    setFutureStatus('');
    setDialogOpen(true);
  };

  const handleConfirmActivate = async () => {
    if (!futureStatus) {
      return;
    }

    try {
      setActivating(true);
      const result = await api.activateFutureStatus(futureStatus);
      if (result.status === 200 || result.status === 207) {
        await onActivated?.();
        setDialogOpen(false);
        toastActivateFutureStatusResult(result.status, result.body);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to activate future status.');
    } finally {
      setActivating(false);
    }
  };

  return (
    <>
      <Button
        variant="contained"
        startIcon={<LightningIcon size={18} weight="bold" aria-hidden />}
        onClick={openDialog}
        sx={(theme) => ({ ...GRID_TOUCH_TARGET_SX(theme), width: { xs: '100%', sm: 'auto' } })}
      >
        Activate Future Status
      </Button>

      <Dialog
        open={dialogOpen}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
        aria-labelledby={titleId}
        slotProps={{
          paper: { tabIndex: -1 },
        }}
      >
        <DialogTitle
          id={titleId}
          sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, pr: 1 }}
        >
          Activate Future Status
          <IconButton aria-label="Close" onClick={closeDialog} disabled={activating} sx={GRID_TOUCH_TARGET_SX}>
            <XIcon size={20} aria-hidden />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ pt: 0.5 }}>
            Change everyone with the selected future status to <strong>Active</strong> across all veterans and
            guardians.
          </Typography>
          <FormControl required fullWidth sx={futureStatusFieldSx}>
            <InputLabel id="waitlist-future-status-label">Future status</InputLabel>
            <Select
              labelId="waitlist-future-status-label"
              value={futureStatus}
              label="Future status"
              required
              onChange={(event) => setFutureStatus(event.target.value)}
            >
              {FUTURE_STATUSES.map((status) => (
                <MenuItem key={status} value={status}>
                  {status}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Options: Future-Spring · Future-Fall · Future-PostRestriction
          </Typography>
          <Alert
            severity="info"
            icon={<InfoIcon size={20} aria-hidden />}
            sx={(theme) => ({
              mt: theme.spacing(2),
              '& .MuiAlert-icon': (theme) => ({ color: theme.palette.info.icon }),
            })}
          >
            This updates <strong>every matching record in the database</strong> — veterans and guardians — not just the
            Waitlist tab you are viewing.
          </Alert>
        </DialogContent>
        <DialogActionBar
          cancel={
            <Button type="button" onClick={closeDialog} disabled={activating} sx={cancelButtonSx}>
              Cancel
            </Button>
          }
          primary={
            <Button
              type="button"
              variant="contained"
              onClick={handleConfirmActivate}
              disabled={activateDisabled}
              aria-describedby={!futureStatus ? activateHelpId : undefined}
              sx={(theme) => ({
                ...GRID_TOUCH_TARGET_SX(theme),
                '&.Mui-disabled': {
                  color: 'text.secondary',
                },
              })}
            >
              {activating ? 'Activating…' : 'Activate'}
            </Button>
          }
          helper={
            !futureStatus ? (
              <DialogActionHelper id={activateHelpId}>
                <InfoIcon size={14} aria-hidden />
                Select a Future status to enable Activate.
              </DialogActionHelper>
            ) : null
          }
        />
      </Dialog>
    </>
  );
}
