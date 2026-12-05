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
import { formatPhoneNumber } from '@/lib/format-phone-number';
import { toast } from '@/components/core/toaster';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';
import { ACTIVITY_PRESET_LABELS, ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { getSheetSections } from '@/components/main/flight/roster-edit-fields';
import { getAssignedTo } from '@/components/main/flight/roster-helpers';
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

const SHEET_FIELD_SX = {
  ...TOUCH_FIELD_SX,
  '& .MuiInputBase-root': {
    minHeight: { xs: 44, md: 40 },
    height: { xs: 44, md: 40 },
  },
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

const VIEW_LABELS = ACTIVITY_PRESET_LABELS;

function normalizeBus(value) {
  return value && value !== 'None' ? value : 'None';
}

function personName(person) {
  return person ? `${person.name_first ?? ''} ${person.name_last ?? ''}`.trim() : '';
}

function buildFormState(pair, preset, guardiansFocus) {
  const sections = getSheetSections(pair, preset, guardiansFocus);
  const values = {};
  for (const section of sections) {
    for (const field of section.fields) {
      if (field.kind !== 'readonly') values[field.key] = field.read(section.person);
    }
  }
  const veteran = pair.people.find((person) => person.type === 'Veteran');
  const guardian = pair.people.find((person) => person.type === 'Guardian');
  if (guardian) {
    values['Guardian.bus'] = guardian.bus && guardian.bus !== 'None' ? guardian.bus : 'None';
  }
  const veteranCaller = veteran ? getAssignedTo(veteran) : '';
  const guardianCaller = guardian ? getAssignedTo(guardian) : '';
  const showsVeteran = sections.some((section) => section.role === 'Veteran');
  const titlePerson = showsVeteran ? veteran : guardian;
  return {
    sections,
    values,
    veteranId: veteran?.id,
    guardianId: guardian?.id,
    veteranCaller,
    guardianAssignedTo: guardianCaller,
    pendingCallerSync: false,
    hasGuardian: Boolean(guardian),
    titleName: personName(titlePerson) || 'Roster entry',
    preset,
  };
}

function valuesEqual(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

function updateErrorMessage(field) {
  return `Failed to update ${field.label}`;
}

function getChangedUpdates(form, baseline, onUpdate) {
  const tasks = [];
  for (const section of form.sections) {
    for (const field of section.fields) {
      if (field.kind === 'readonly') continue;
      const next = form.values[field.key];
      if (next === baseline.values[field.key]) continue;
      tasks.push({
        run: async () => {
          await onUpdate(field.personId, field.role, field.toPayload(next));
          if (field.cascadeToGuardian && form.guardianId) {
            await onUpdate(form.guardianId, 'Guardian', field.toPayload(next));
          }
        },
        errorMessage: updateErrorMessage(field),
        rebase: (nextBaseline) => {
          nextBaseline.values = { ...nextBaseline.values, [field.key]: next };
        },
      });
    }
  }
  return tasks;
}

export function RosterMobileEditSheet({
  pair,
  open,
  onClose,
  onUpdate,
  onDirtyChange,
  returnFocusRef,
  activityPreset = ACTIVITY_PRESETS.OPS,
  guardiansFocus = false,
}) {
  const titleId = React.useId();
  const dialogRef = React.useRef(null);
  const editTriggerRef = React.useRef(null);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [baseline, setBaseline] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [unsavedDialogOpen, setUnsavedDialogOpen] = React.useState(false);

  React.useLayoutEffect(() => {
    if (pair && open) {
      const fromGrid = returnFocusRef?.current;
      if (fromGrid instanceof HTMLElement) {
        editTriggerRef.current = fromGrid;
      } else if (typeof document !== 'undefined') {
        const active = document.activeElement;
        if (active instanceof HTMLElement) {
          const label = active.getAttribute('aria-label');
          if (typeof label === 'string' && label.startsWith('Edit ')) {
            editTriggerRef.current = active;
          }
        }
      }
      const next = buildFormState(pair, activityPreset, guardiansFocus);
      setBaseline(next);
      setForm(next);
      setSaving(false);
      setUnsavedDialogOpen(false);
    }
  }, [pair, open, returnFocusRef]); // eslint-disable-line react-hooks/exhaustive-deps -- view is snapshotted at open

  const isDirty =
    form && baseline ? !valuesEqual(form.values, baseline.values) || Boolean(form.pendingCallerSync) : false;

  React.useEffect(() => {
    onDirtyChange?.(open && isDirty);
    return () => {
      onDirtyChange?.(false);
    };
  }, [open, isDirty, onDirtyChange]);

  const vBus = form?.values['Veteran.bus'];
  const gBus = form?.values['Guardian.bus'];
  const showsBothBuses = vBus !== undefined && gBus !== undefined;
  const busesMatch = showsBothBuses && normalizeBus(gBus) === normalizeBus(vBus);
  const busMismatch = showsBothBuses && !busesMatch;
  const veteranCallerValue =
    form?.values['Veteran.assigned_to'] !== undefined ? form.values['Veteran.assigned_to'] : form?.veteranCaller ?? '';
  const callerMismatch =
    form?.preset === ACTIVITY_PRESETS.CALLER &&
    form?.hasGuardian &&
    veteranCallerValue !== (form?.guardianAssignedTo ?? '');
  const setValue = (key, value) =>
    setForm((current) => (current ? { ...current, values: { ...current.values, [key]: value } } : current));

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
      if (!current) return current;
      const values = { ...current.values, 'Veteran.bus': nextBus };
      if ('Guardian.bus' in values) values['Guardian.bus'] = nextBus;
      return { ...current, values };
    });
  };

  const handleUseVeteranBus = () => {
    setForm((current) =>
      current ? { ...current, values: { ...current.values, 'Guardian.bus': current.values['Veteran.bus'] } } : current
    );
  };

  const handleSyncGuardianCaller = () => {
    setForm((current) => (current ? { ...current, pendingCallerSync: true } : current));
  };

  const handleSave = async () => {
    if (!form || !baseline || !onUpdate || saving || !isDirty) {
      return;
    }

    const tasks = getChangedUpdates(form, baseline, onUpdate);
    if (form.pendingCallerSync && form.guardianId) {
      tasks.push({
        run: async () => {
          await onUpdate(form.guardianId, 'Guardian', {
            call: { assigned_to: veteranCallerValue },
          });
        },
        errorMessage: 'Failed to sync guardian caller',
        rebase: (nextBaseline) => {
          nextBaseline.pendingCallerSync = false;
          nextBaseline.guardianAssignedTo = veteranCallerValue;
        },
      });
    }
    if (tasks.length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    let nextBaseline = { ...baseline, values: { ...baseline.values } };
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

  const renderField = (field, section) => {
    const value = form?.values[field.key];
    const label = field.label;
    const common = { disabled: saving };
    switch (field.kind) {
      case 'readonly': {
        const readonlyRaw =
          value !== undefined && value !== null ? value : field.read(section.person);
        return (
          <Box key={field.key}>
            <Stack
              direction="row"
              spacing={1}
              sx={{ justifyContent: 'space-between', minHeight: 32, alignItems: 'center' }}
            >
              <Typography variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography variant="body2" sx={{ textAlign: 'right' }}>
                {field.format(readonlyRaw)}
              </Typography>
            </Stack>
            {field.columnId === 'bus' && field.role === 'Guardian' ? (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                Follows the veteran
              </Typography>
            ) : null}
          </Box>
        );
      }
      case 'bus':
        return (
          <TextField
            key={field.key}
            {...common}
            select
            fullWidth
            label={label}
            value={value}
            onChange={
              field.role === 'Veteran'
                ? handleVeteranBusChange
                : (event) => setValue(field.key, event.target.value)
            }
            sx={SHEET_FIELD_SX}
            slotProps={{
              select: { native: false },
            }}
          >
            {busMenuItems}
          </TextField>
        );
      case 'select': {
        const menuOptions = field.options.includes(value) ? field.options : [value, ...field.options];
        return (
          <TextField
            key={field.key}
            {...common}
            select
            fullWidth
            label={label}
            value={value}
            onChange={(event) => setValue(field.key, event.target.value)}
            sx={SHEET_FIELD_SX}
            slotProps={{
              select: { native: false },
            }}
          >
            {menuOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
        );
      }
      case 'checkbox':
        return (
          <Box key={field.key}>
            <FormControlLabel
              sx={CHECKBOX_ROW_SX}
              control={
                <Checkbox
                  checked={Boolean(value)}
                  onChange={(event) => setValue(field.key, event.target.checked)}
                  disabled={saving}
                  inputProps={{ 'aria-label': label }}
                  sx={{ '--Button-minHeight': '44px', p: 1 }}
                />
              }
              label={label}
            />
            {field.context?.(section.person) ? (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 5.5, mt: -0.5 }}>
                {field.context(section.person)}
              </Typography>
            ) : null}
          </Box>
        );
      case 'multiline':
        return (
          <TextField
            key={field.key}
            {...common}
            fullWidth
            multiline
            minRows={2}
            maxRows={6}
            label={label}
            value={value}
            onChange={(event) => setValue(field.key, event.target.value)}
            sx={TOUCH_FIELD_SX}
          />
        );
      case 'phone':
        return (
          <TextField
            key={field.key}
            {...common}
            fullWidth
            label={label}
            type="tel"
            value={value}
            onChange={(event) => setValue(field.key, event.target.value)}
            onBlur={(event) => setValue(field.key, formatPhoneNumber(event.target.value))}
            slotProps={{ htmlInput: { inputMode: 'tel', autoComplete: 'tel' } }}
            sx={SHEET_FIELD_SX}
          />
        );
      default:
        return (
          <TextField
            key={field.key}
            {...common}
            fullWidth
            label={label}
            placeholder={field.placeholder}
            value={value}
            onChange={(event) => setValue(field.key, event.target.value)}
            sx={SHEET_FIELD_SX}
          />
        );
    }
  };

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
                <Box sx={{ minWidth: 0 }}>
                  <Typography id={titleId} component="h2" variant="h6" sx={{ fontWeight: 600, pr: 1 }}>
                    Edit {form.titleName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {`${VIEW_LABELS[form.preset] ?? 'Ops'} view`}
                  </Typography>
                </Box>
                <IconButton aria-label="Close" onClick={requestClose} disabled={saving} sx={CLOSE_ICON_SX}>
                  <XIcon size={20} />
                </IconButton>
              </Stack>

              <Box sx={{ flex: 1, overflow: 'auto', px: 2, pb: 2 }}>
                <Stack spacing={2}>
                  {busMismatch ? (
                    <Alert severity="warning" sx={{ alignItems: 'flex-start', '& .MuiAlert-message': { width: '100%' } }}>
                      <Stack spacing={1} sx={{ width: '100%' }}>
                        <Typography component="span" variant="body2" sx={{ display: 'block', fontWeight: 600 }}>
                          Bus mismatch
                        </Typography>
                        <Typography component="span" variant="body2">
                          {`Veteran is on ${formatBusDisplay(vBus)}. Guardian is on ${formatBusDisplay(gBus)}.`}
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
                            '&:hover': { borderColor: 'currentColor', bgcolor: 'action.hover' },
                          }}
                        >
                          Use veteran&apos;s bus
                        </Button>
                      </Stack>
                    </Alert>
                  ) : null}

                  {callerMismatch && !form.pendingCallerSync ? (
                    <Alert severity="warning" sx={{ alignItems: 'flex-start', '& .MuiAlert-message': { width: '100%' } }}>
                      <Stack spacing={1} sx={{ width: '100%' }}>
                        <Typography component="span" variant="body2" sx={{ display: 'block', fontWeight: 600 }}>
                          Sync guardian to veteran
                        </Typography>
                        <Typography component="span" variant="body2">
                          {`Veteran caller is ${veteranCallerValue || '—'}. Guardian caller is ${form.guardianAssignedTo || '—'}.`}
                        </Typography>
                        <Button
                          color="inherit"
                          variant="outlined"
                          onClick={handleSyncGuardianCaller}
                          disabled={saving}
                          sx={{
                            ...ALERT_ACTION_SX,
                            alignSelf: 'flex-start',
                            whiteSpace: 'nowrap',
                            borderColor: 'currentColor',
                            '&:hover': { borderColor: 'currentColor', bgcolor: 'action.hover' },
                          }}
                        >
                          Sync guardian to veteran
                        </Button>
                      </Stack>
                    </Alert>
                  ) : null}

                  {form.sections.map((section) => (
                    <Box
                      component="section"
                      key={section.role}
                      aria-label={`${section.role} ${personName(section.person)}`}
                    >
                      <Typography
                        variant="overline"
                        component="h3"
                        sx={{ display: 'block', fontWeight: 700, lineHeight: 1.6, color: 'text.secondary', mb: 1 }}
                      >
                        {`${section.role} · ${personName(section.person)}`}
                      </Typography>
                      <Stack spacing={1.5}>
                        {section.fields.map((field) => renderField(field, section))}
                        {section.role === 'Guardian' && 'Veteran.assigned_to' in form.values ? (
                          <Typography variant="body2" color="text.secondary">
                            {`Caller: ${form.guardianAssignedTo || '—'} (follows the veteran when you save)`}
                          </Typography>
                        ) : null}
                      </Stack>
                    </Box>
                  ))}

                  {form.sections.every((section) => section.fields.every((field) => field.kind === 'readonly')) ? (
                    <Typography variant="body2" color="text.secondary">
                      Nothing in this view is edited from the roster. Switch views to edit roster fields.
                    </Typography>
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