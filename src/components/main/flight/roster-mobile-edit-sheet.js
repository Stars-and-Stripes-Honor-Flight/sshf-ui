'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Drawer from '@mui/material/Drawer';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { formatBusDisplay } from '@/lib/bus-display';
import { toast } from '@/components/core/toaster';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';
import { TOUCH_FIELD_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const BUS_OPTIONS = [
  'None',
  'Alpha1',
  'Alpha2',
  'Alpha3',
  'Alpha4',
  'Alpha5',
  'Bravo1',
  'Bravo2',
  'Bravo3',
  'Bravo4',
  'Bravo5',
];

const FOOTER_BUTTON_SX = {
  ...TOUCH_TARGET_SX,
  '--Button-minHeight': '44px',
};

const CLOSE_ICON_SX = {
  ...TOUCH_TARGET_SX,
  '--Button-minHeight': '44px',
  width: 44,
  minWidth: 44,
  height: 44,
};

const ALERT_ACTION_SX = {
  '--Button-minHeight': '44px',
};

const CHECKBOX_ROW_SX = {
  minHeight: 44,
  ml: 0,
  mr: 0,
  alignItems: 'center',
};

const SHEET_PAPER_SX = {
  width: '100%',
  height: '100dvh',
  maxHeight: '100dvh',
  margin: 0,
  top: 'auto',
  bottom: 0,
  left: 0,
  right: 0,
  borderRadius: 0,
  bgcolor: 'transparent',
  boxShadow: 'none',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'flex-end',
  outline: 'none',
  position: 'relative',
};

function normalizeBus(value) {
  return value && value !== 'None' ? value : 'None';
}

function buildFormState(pair) {
  const veteran = pair.people.find((person) => person.type === 'Veteran');
  const guardian = pair.people.find((person) => person.type === 'Guardian');
  return {
    veteranId: veteran?.id,
    guardianId: guardian?.id,
    veteranBus: normalizeBus(veteran?.bus),
    veteranSeat: veteran?.seat ?? '',
    guardianBus: normalizeBus(guardian?.bus),
    guardianSeat: guardian?.seat ?? '',
    waiver: Boolean(guardian?.flight_waiver),
    seeMedical: Boolean(guardian?.flight_training_see_doc),
    hasGuardian: Boolean(guardian),
    titleName: veteran ? `${veteran.name_first} ${veteran.name_last}`.trim() : 'Roster entry',
  };
}

function formEquals(a, b) {
  return (
    a.veteranBus === b.veteranBus &&
    a.veteranSeat === b.veteranSeat &&
    a.guardianBus === b.guardianBus &&
    a.guardianSeat === b.guardianSeat &&
    a.waiver === b.waiver &&
    a.seeMedical === b.seeMedical
  );
}

function getChangedUpdates(form, baseline, onUpdate) {
  const tasks = [];

  if (form.veteranSeat !== baseline.veteranSeat && form.veteranId) {
    tasks.push({
      run: () => onUpdate(form.veteranId, 'Veteran', { flight: { seat: form.veteranSeat } }),
      errorMessage: 'Failed to update seat',
      rebase: (next) => {
        next.veteranSeat = form.veteranSeat;
      },
    });
  }

  if (form.guardianSeat !== baseline.guardianSeat && form.guardianId) {
    tasks.push({
      run: () => onUpdate(form.guardianId, 'Guardian', { flight: { seat: form.guardianSeat } }),
      errorMessage: 'Failed to update seat',
      rebase: (next) => {
        next.guardianSeat = form.guardianSeat;
      },
    });
  }

  if (form.veteranBus !== baseline.veteranBus && form.veteranId) {
    tasks.push({
      run: () => onUpdate(form.veteranId, 'Veteran', { flight: { bus: form.veteranBus } }),
      errorMessage: 'Failed to update bus',
      rebase: (next) => {
        next.veteranBus = form.veteranBus;
      },
    });
  }

  if (form.hasGuardian && form.guardianBus !== baseline.guardianBus && form.guardianId) {
    tasks.push({
      run: () => onUpdate(form.guardianId, 'Guardian', { flight: { bus: form.guardianBus } }),
      errorMessage: 'Failed to update bus',
      rebase: (next) => {
        next.guardianBus = form.guardianBus;
      },
    });
  }

  if (form.hasGuardian && form.waiver !== baseline.waiver && form.guardianId) {
    tasks.push({
      run: () => onUpdate(form.guardianId, 'Guardian', { flight_waiver: form.waiver }),
      errorMessage: 'Failed to update waiver',
      rebase: (next) => {
        next.waiver = form.waiver;
      },
    });
  }

  if (form.hasGuardian && form.seeMedical !== baseline.seeMedical && form.guardianId) {
    tasks.push({
      run: () => onUpdate(form.guardianId, 'Guardian', { flight_training_see_doc: form.seeMedical }),
      errorMessage: 'Failed to update See Medical',
      rebase: (next) => {
        next.seeMedical = form.seeMedical;
      },
    });
  }

  return tasks;
}

export function RosterMobileEditSheet({ pair, open, onClose, onUpdate, onDirtyChange }) {
  const titleId = React.useId();
  const dialogRef = React.useRef(null);
  const editTriggerRef = React.useRef(null);
  const pendingEditTriggerRef = React.useRef(null);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [baseline, setBaseline] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [unsavedDialogOpen, setUnsavedDialogOpen] = React.useState(false);

  React.useEffect(() => {
    const onPointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }
      const label = target.getAttribute('aria-label');
      if (typeof label === 'string' && label.startsWith('Edit ')) {
        pendingEditTriggerRef.current = target;
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, []);

  React.useLayoutEffect(() => {
    if (pair && open) {
      if (pendingEditTriggerRef.current) {
        editTriggerRef.current = pendingEditTriggerRef.current;
        pendingEditTriggerRef.current = null;
      }
      const next = buildFormState(pair);
      setBaseline(next);
      setForm(next);
      setSaving(false);
      setUnsavedDialogOpen(false);
    }
  }, [pair, open]);

  const isDirty = form && baseline ? !formEquals(form, baseline) : false;

  React.useEffect(() => {
    onDirtyChange?.(open && isDirty);
    return () => {
      onDirtyChange?.(false);
    };
  }, [open, isDirty, onDirtyChange]);

  // Keep roster links reachable for the page-level unsaved-changes guard while the sheet is open.
  React.useEffect(() => {
    if (!open || typeof document === 'undefined') {
      return undefined;
    }
    const revealMainContent = () => {
      for (const node of document.querySelectorAll('[aria-hidden="true"]')) {
        if (node.getAttribute('role') === 'dialog') {
          continue;
        }
        if (node.closest('[role="dialog"][aria-modal="true"]') && !node.getAttribute('role')) {
          continue;
        }
        node.removeAttribute('aria-hidden');
      }
    };
    revealMainContent();
    const frame = window.requestAnimationFrame(revealMainContent);
    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [open, isDirty, saving, unsavedDialogOpen]);

  const busesMatch =
    form?.hasGuardian && normalizeBus(form.guardianBus) === normalizeBus(form.veteranBus);
  const busMismatch = form?.hasGuardian && !busesMatch;

  const requestClose = React.useCallback(() => {
    if (isDirty) {
      setUnsavedDialogOpen(true);
      return;
    }
    onClose();
  }, [isDirty, onClose]);

  const handleModalClose = React.useCallback(
    (_event, reason) => {
      if (saving) {
        return;
      }
      if (reason === 'backdropClick' || reason === 'escapeKeyDown') {
        requestClose();
      }
    },
    [requestClose, saving]
  );

  const handleBackdropClose = React.useCallback(
    (event) => {
      handleModalClose(event, 'backdropClick');
    },
    [handleModalClose]
  );

  const handleSlideEntered = React.useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) {
      dialog.focus({ preventScroll: true });
    }
  }, []);

  const handleSlideExited = React.useCallback(() => {
    const trigger = editTriggerRef.current;
    setForm(null);
    setBaseline(null);
    setSaving(false);
    setUnsavedDialogOpen(false);
    editTriggerRef.current = null;

    window.requestAnimationFrame(() => {
      const active = document.activeElement;
      if (
        (active === document.body || active == null) &&
        trigger instanceof HTMLElement &&
        document.contains(trigger)
      ) {
        trigger.focus({ preventScroll: true });
      }
    });
  }, []);

  const handleVeteranBusChange = (event) => {
    const nextBus = event.target.value;
    setForm((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        veteranBus: nextBus,
        guardianBus: current.hasGuardian ? nextBus : current.guardianBus,
      };
    });
  };

  const handleGuardianBusChange = (event) => {
    const nextBus = event.target.value;
    setForm((current) => (current ? { ...current, guardianBus: nextBus } : current));
  };

  const handleUseVeteranBus = () => {
    setForm((current) =>
      current ? { ...current, guardianBus: current.veteranBus } : current
    );
  };

  const handleSave = async () => {
    if (!form || !baseline || !onUpdate || saving || !isDirty) {
      return;
    }

    const tasks = getChangedUpdates(form, baseline, onUpdate);
    if (tasks.length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    let nextBaseline = { ...baseline };
    let hadFailure = false;

    for (const task of tasks) {
      try {
        await task.run();
        task.rebase(nextBaseline);
      } catch {
        toast.error(task.errorMessage);
        hadFailure = true;
      }
    }

    setBaseline(nextBaseline);
    setSaving(false);

    if (hadFailure) {
      return;
    }

    toast.success('Saved');
    onClose();
  };

  const busMenuItems = BUS_OPTIONS.map((bus) => (
    <MenuItem key={bus} value={bus}>
      {bus === 'None' ? 'None' : formatBusDisplay(bus)}
    </MenuItem>
  ));

  return (
    <>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={handleModalClose}
        hideBackdrop
        transitionDuration={prefersReducedMotion ? 0 : undefined}
        SlideProps={{
          onEntered: handleSlideEntered,
          onExited: handleSlideExited,
        }}
        PaperProps={{
          ref: dialogRef,
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': form ? titleId : undefined,
          tabIndex: -1,
          sx: SHEET_PAPER_SX,
        }}
      >
        {form ? (
          <>
            <Box
              aria-hidden="true"
              onClick={handleBackdropClose}
              sx={{
                position: 'absolute',
                inset: 0,
                bgcolor: 'rgba(0, 0, 0, 0.5)',
              }}
            />
            <Box
              sx={{
                position: 'relative',
                top: 'auto',
                bottom: 0,
                width: '100%',
                maxHeight: 'min(92vh, 720px)',
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16,
                bgcolor: 'background.paper',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  width: 40,
                  height: 4,
                  borderRadius: 2,
                  bgcolor: 'action.disabled',
                  mx: 'auto',
                  mt: 1.5,
                  flexShrink: 0,
                }}
              />
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: 'flex-start', justifyContent: 'space-between', px: 2, pt: 1, pb: 1 }}
              >
                <Typography id={titleId} component="h2" variant="h6" sx={{ fontWeight: 600, pr: 1 }}>
                  Edit {form.titleName}
                </Typography>
                <IconButton aria-label="Close" onClick={requestClose} disabled={saving} sx={CLOSE_ICON_SX}>
                  <XIcon size={20} />
                </IconButton>
              </Stack>

              <Box sx={{ flex: 1, overflow: 'auto', px: 2, pb: 2 }}>
                <Stack spacing={2}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    Veteran
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <TextField
                      select
                      fullWidth
                      label="Veteran Bus"
                      value={form.veteranBus}
                      onChange={handleVeteranBusChange}
                      disabled={saving}
                      sx={TOUCH_FIELD_SX}
                      slotProps={{
                        select: { native: false },
                      }}
                    >
                      {busMenuItems}
                    </TextField>
                    <TextField
                      fullWidth
                      label="Veteran Seat"
                      value={form.veteranSeat}
                      onChange={(event) =>
                        setForm((current) => (current ? { ...current, veteranSeat: event.target.value } : current))
                      }
                      disabled={saving}
                      sx={TOUCH_FIELD_SX}
                    />
                  </Stack>

                  {form.hasGuardian ? (
                    <>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Guardian
                      </Typography>
                      <Stack direction="row" spacing={1}>
                        <TextField
                          select
                          fullWidth
                          label="Guardian Bus"
                          value={form.guardianBus}
                          onChange={handleGuardianBusChange}
                          disabled={saving}
                          helperText={busesMatch ? "Matches veteran's bus" : undefined}
                          sx={TOUCH_FIELD_SX}
                          slotProps={{
                            select: { native: false },
                          }}
                        >
                          {busMenuItems}
                        </TextField>
                        <TextField
                          fullWidth
                          label="Guardian Seat"
                          value={form.guardianSeat}
                          onChange={(event) =>
                            setForm((current) =>
                              current ? { ...current, guardianSeat: event.target.value } : current
                            )
                          }
                          disabled={saving}
                          sx={TOUCH_FIELD_SX}
                        />
                      </Stack>

                      {busMismatch ? (
                        <Alert
                          severity="warning"
                          sx={{ alignItems: 'flex-start', '& .MuiAlert-message': { width: '100%' } }}
                        >
                          <Stack spacing={1} sx={{ width: '100%' }}>
                            <Typography component="span" variant="body2" sx={{ display: 'block', fontWeight: 600 }}>
                              Bus mismatch
                            </Typography>
                            <Typography component="span" variant="body2">
                              {`Veteran is on ${formatBusDisplay(form.veteranBus)}. Guardian is on ${formatBusDisplay(form.guardianBus)}.`}
                            </Typography>
                            <Button
                              color="inherit"
                              variant="outlined"
                              onClick={handleUseVeteranBus}
                              disabled={saving}
                              sx={{
                                ...ALERT_ACTION_SX,
                                alignSelf: 'flex-start',
                                whiteSpace: 'nowrap',
                                borderColor: 'currentColor',
                                '&:hover': { borderColor: 'currentColor' },
                              }}
                            >
                              Use veteran&apos;s bus
                            </Button>
                          </Stack>
                        </Alert>
                      ) : null}

                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Training
                      </Typography>
                      <FormControlLabel
                        sx={CHECKBOX_ROW_SX}
                        control={
                          <Checkbox
                            checked={form.waiver}
                            onChange={(event) =>
                              setForm((current) => (current ? { ...current, waiver: event.target.checked } : current))
                            }
                            disabled={saving}
                            inputProps={{ 'aria-label': 'Waiver' }}
                            sx={{ '--Button-minHeight': '44px', p: 1 }}
                          />
                        }
                        label="Waiver"
                      />

                      <FormControlLabel
                        sx={CHECKBOX_ROW_SX}
                        control={
                          <Checkbox
                            checked={form.seeMedical}
                            onChange={(event) =>
                              setForm((current) =>
                                current ? { ...current, seeMedical: event.target.checked } : current
                              )
                            }
                            disabled={saving}
                            inputProps={{ 'aria-label': 'See Medical' }}
                            sx={{ '--Button-minHeight': '44px', p: 1 }}
                          />
                        }
                        label="See Medical"
                      />
                    </>
                  ) : null}
                </Stack>
              </Box>

              <Stack
                spacing={1}
                sx={{
                  position: 'sticky',
                  bottom: 0,
                  px: 2,
                  pt: 1,
                  pb: 'calc(8px + env(safe-area-inset-bottom))',
                  borderTop: 1,
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                }}
              >
                {saving ? (
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 0.5 }}>
                    Saving…
                  </Typography>
                ) : null}
                <Stack direction="row" spacing={1}>
                  <Button fullWidth variant="outlined" onClick={requestClose} disabled={saving} sx={FOOTER_BUTTON_SX}>
                    Cancel
                  </Button>
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={handleSave}
                    disabled={!isDirty || saving}
                    sx={FOOTER_BUTTON_SX}
                  >
                    Save
                  </Button>
                </Stack>
              </Stack>
            </Box>
          </>
        ) : null}
      </Drawer>

      <UnsavedChangesDialog
        open={unsavedDialogOpen}
        onClose={() => setUnsavedDialogOpen(false)}
        onDiscard={() => {
          setUnsavedDialogOpen(false);
          onClose();
        }}
        entityType="roster entry"
      />
    </>
  );
}