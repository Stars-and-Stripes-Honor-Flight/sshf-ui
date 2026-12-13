'use client';

import * as React from 'react';
import Link from 'next/link';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { CheckCircle as CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { paths } from '@/paths';
import { formatBusDisplay } from '@/lib/bus-display';
import { formatPhoneNumber } from '@/lib/format-phone-number';
import { ACTIVITY_PRESET_LABELS, ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { getTrainingTypeOptions } from '@/components/main/flight/roster-helpers';
import { formatRosterBirthDate } from '@/components/main/flight/roster-format';
import { RosterToolbar } from '@/components/main/flight/roster-toolbar';
import { TOUCH_FIELD_SX, TOUCH_ICON_BUTTON_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';
import {
  TRAINING_QUICK_FILTERS,
  buildTrainingCheckInUpdatePayload,
  computeTrainingProgressStats,
  filterTrainingQueueRows,
  guardianDisplayName,
  initialDrawerFormState,
  loadCheckedInTodayIds,
  saveCheckedInTodayIds,
  trainingCheckInDetailPersonPatch,
  veteranDisplayName,
} from '@/components/main/flight/training-check-in-helpers';

const FILTER_LABELS = {
  [TRAINING_QUICK_FILTERS.NOT_TRAINED]: 'Not trained',
  [TRAINING_QUICK_FILTERS.MISSING_WAIVER]: 'Missing waiver',
  [TRAINING_QUICK_FILTERS.SEE_DOC]: 'See Doc',
  [TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY]: 'Checked in today',
};

const TOGGLE_BUTTON_SX = {
  ...TOUCH_TARGET_SX,
  minHeight: 48,
  textTransform: 'none',
  fontWeight: 600,
};

function TrainingProgressStrip({ stats, flightName, flightDate }) {
  const { total, trained, waivers, seeDoc, percent } = stats;
  return (
    <Stack spacing={1} sx={{ width: '100%' }} aria-live="polite">
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {flightName}
          </Typography>
          {flightDate ? (
            <Typography variant="body2" color="text.secondary">
              {flightDate}
            </Typography>
          ) : null}
          <Chip size="small" label={ACTIVITY_PRESET_LABELS[ACTIVITY_PRESETS.TRAINING]} color="primary" variant="outlined" />
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {`${trained} of ${total} trained · ${waivers} waivers · ${seeDoc} See Doc`}
        </Typography>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <LinearProgress
          variant="determinate"
          value={percent}
          aria-label="Training progress"
          sx={{
            flex: 1,
            height: 10,
            borderRadius: 1,
            bgcolor: 'success.50',
            '& .MuiLinearProgress-bar': { bgcolor: 'success.main', borderRadius: 1 },
          }}
        />
        <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 40, textAlign: 'right' }}>
          {`${percent}%`}
        </Typography>
      </Stack>
    </Stack>
  );
}

function StatusPills({ guardian }) {
  const pills = [];
  if (guardian.training_complete === true) {
    pills.push({ key: 'trained', label: 'Trained ✓', color: 'success' });
  } else {
    pills.push({ key: 'needs', label: 'Needs Training', color: 'warning' });
  }
  if (guardian.flight_waiver === true) {
    pills.push({ key: 'waiver', label: 'Waiver ✓', color: 'default' });
  }
  if (guardian.flight_training_see_doc === true) {
    pills.push({ key: 'see', label: 'See Doc', color: 'info' });
  }
  return (
    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
      {pills.map((pill) => (
        <Chip key={pill.key} size="small" label={pill.label} color={pill.color} variant="outlined" />
      ))}
    </Stack>
  );
}

function TrainingCheckInQueue({ rows, selectedGuardianId, onSelect, readOnly }) {
  return (
    <Box
      component="ul"
      role="listbox"
      aria-label="Training check-in queue"
      sx={{ listStyle: 'none', m: 0, p: 0 }}
    >
      {rows.length === 0 ? (
        <Box component="li" role="presentation" sx={{ py: 4, textAlign: 'center', listStyle: 'none' }}>
          <Typography color="text.secondary">No guardians match this filter.</Typography>
        </Box>
      ) : null}
      {rows.map(({ guardian, veteran }) => {
        const selected = guardian.id === selectedGuardianId;
        const veteranLine = veteranDisplayName(veteran);
        return (
          <Box
            component="li"
            key={guardian.id}
            role="option"
            aria-selected={selected}
          >
            <Button
              onClick={() => onSelect(guardian.id)}
              disabled={readOnly}
              fullWidth
              sx={{
                justifyContent: 'flex-start',
                textAlign: 'left',
                py: 1.5,
                px: 2,
                borderRadius: 0,
                borderBottom: 1,
                borderColor: 'divider',
                bgcolor: selected ? 'action.selected' : 'transparent',
                '&:hover': { bgcolor: selected ? 'action.selected' : 'action.hover' },
              }}
            >
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ width: '100%', alignItems: { md: 'center' } }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {guardianDisplayName(guardian)}
                  </Typography>
                  {veteranLine ? (
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {veteranLine}
                    </Typography>
                  ) : null}
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
                  {guardian.phone_mbl ? formatPhoneNumber(guardian.phone_mbl) : '—'}
                </Typography>
                <StatusPills guardian={guardian} />
              </Stack>
            </Button>
          </Box>
        );
      })}
    </Box>
  );
}

function TrainingCheckInDrawer({
  open,
  onClose,
  guardian,
  veteran,
  sessionDefault,
  trainingTypeOptions,
  formState,
  onFormChange,
  onCheckIn,
  saving,
  readOnly,
}) {
  if (!guardian) {
    return null;
  }

  const veteranMeta = veteran
    ? [veteran.group, veteran.bus ? formatBusDisplay(veteran.bus) : null].filter(Boolean).join(' · ')
    : '';

  const toggleField = (key) => {
    onFormChange({ ...formState, [key]: !formState[key] });
  };

  const trainedLabel = `Trained (${(formState.trainingType || sessionDefault).trim() || sessionDefault})`;

  return (
    <Stack spacing={2} sx={{ height: '100%', p: 2 }} aria-label="Training check-in drawer">
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {guardianDisplayName(guardian)}
          </Typography>
          {veteran ? (
            <Typography variant="body2" color="text.secondary">
              Paired veteran:{' '}
              <Link href={paths.main.veterans.details(veteran.id)} style={{ fontWeight: 600 }}>
                {veteranDisplayName(veteran)}
              </Link>
              {veteranMeta ? ` · ${veteranMeta}` : ''}
            </Typography>
          ) : null}
          <Typography variant="body2" color="text.secondary">
            DOB: {formatRosterBirthDate(guardian.birth_date)}
          </Typography>
        </Box>
        <IconButton aria-label="Close check-in drawer" onClick={onClose} sx={TOUCH_ICON_BUTTON_SX}>
          <XIcon size={20} />
        </IconButton>
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
        <TextField
          label="Middle name"
          value={formState.middleName}
          onChange={(e) => onFormChange({ ...formState, middleName: e.target.value })}
          size="small"
          fullWidth
          disabled={readOnly || saving}
          sx={TOUCH_FIELD_SX}
        />
        <TextField
          label="Mobile"
          value={formState.mobile}
          onChange={(e) => onFormChange({ ...formState, mobile: e.target.value })}
          onBlur={(e) => onFormChange({ ...formState, mobile: formatPhoneNumber(e.target.value) })}
          size="small"
          fullWidth
          disabled={readOnly || saving}
          sx={TOUCH_FIELD_SX}
        />
      </Stack>

      <Stack spacing={1}>
        {[
          { key: 'trained', label: trainedLabel },
          { key: 'waiver', label: 'Waiver Signed' },
          { key: 'paid', label: 'Paid' },
          { key: 'seeDoc', label: 'See Doc' },
        ].map(({ key, label }) => (
          <Button
            key={key}
            variant={formState[key] ? 'contained' : 'outlined'}
            onClick={() => toggleField(key)}
            disabled={readOnly || saving}
            fullWidth
            sx={TOGGLE_BUTTON_SX}
          >
            {label}
          </Button>
        ))}
      </Stack>

      <FormControl fullWidth size="small" sx={TOUCH_FIELD_SX} disabled={readOnly || saving}>
        <InputLabel id="training-type-label">Training Type</InputLabel>
        <Select
          labelId="training-type-label"
          label="Training Type"
          value={formState.trainingType}
          onChange={(e) => onFormChange({ ...formState, trainingType: e.target.value })}
        >
          {trainingTypeOptions.map((type) => (
            <MenuItem key={type} value={type}>
              {type}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <TextField
        label="Training Notes"
        value={formState.trainingNotes}
        onChange={(e) => onFormChange({ ...formState, trainingNotes: e.target.value })}
        multiline
        minRows={2}
        disabled={readOnly || saving}
        sx={TOUCH_FIELD_SX}
      />

      <Button
        variant="contained"
        onClick={onCheckIn}
        disabled={readOnly || saving}
        sx={{
          ...TOUCH_TARGET_SX,
          '--Button-minHeight': { xs: '44px', md: '48px' },
          minHeight: { xs: 44, md: 48 },
        }}
      >
        {saving ? 'Saving…' : 'Check in & Next'}
      </Button>
    </Stack>
  );
}

function TrainingFilterChips({ chipCounts, activeFilter, onFilterChange, isMobile }) {
  const order = [
    TRAINING_QUICK_FILTERS.NOT_TRAINED,
    TRAINING_QUICK_FILTERS.MISSING_WAIVER,
    TRAINING_QUICK_FILTERS.SEE_DOC,
    TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY,
  ];
  const visibleOnMobile = order.slice(0, 2);
  const overflow = order.slice(2);
  const [anchor, setAnchor] = React.useState(null);

  const renderChip = (filterKey) => (
    <Chip
      key={filterKey}
      label={`${FILTER_LABELS[filterKey]} (${chipCounts[filterKey] ?? 0})`}
      clickable
      color={activeFilter === filterKey ? 'primary' : 'default'}
      variant={activeFilter === filterKey ? 'filled' : 'outlined'}
      onClick={() => onFilterChange(activeFilter === filterKey ? null : filterKey)}
      sx={{ flexShrink: 0 }}
    />
  );

  if (isMobile) {
    return (
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'nowrap', overflow: 'hidden', alignItems: 'center' }}>
        {visibleOnMobile.map(renderChip)}
        <Chip
          label={`+${overflow.length} more`}
          variant="outlined"
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-haspopup="true"
          aria-expanded={Boolean(anchor)}
        />
        <Popover
          open={Boolean(anchor)}
          anchorEl={anchor}
          onClose={() => setAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        >
          <Stack spacing={1} sx={{ p: 1.5, maxWidth: 280 }}>
            {overflow.map(renderChip)}
          </Stack>
        </Popover>
      </Stack>
    );
  }

  return (
    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
      {order.map(renderChip)}
    </Stack>
  );
}

function UndoBar({ undoState, onUndo }) {
  if (!undoState) {
    return null;
  }
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        alignItems: 'center',
        px: 2,
        py: 1,
        bgcolor: 'success.50',
        borderTop: 1,
        borderColor: 'divider',
      }}
      role="status"
    >
      <CheckCircleIcon size={18} weight="fill" color="var(--mui-palette-success-main)" />
      <Typography variant="body2" sx={{ flex: 1 }}>
        Saved ✓ {undoState.name}
      </Typography>
      <Button size="small" onClick={onUndo}>
        Undo
      </Button>
    </Stack>
  );
}

export function TrainingCheckInMode({
  pairs,
  flightId,
  flightName,
  flightDate,
  readOnly,
  sessionDefault,
  onSessionDefaultChange,
  trainingTypeOptions,
  onBatchCheckIn,
  rosterToolbarProps,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const searchRef = React.useRef(null);

  const [search, setSearch] = React.useState('');
  const [quickFilter, setQuickFilter] = React.useState(TRAINING_QUICK_FILTERS.NOT_TRAINED);
  const [checkedInTodayIds, setCheckedInTodayIds] = React.useState(() => loadCheckedInTodayIds(flightId));
  const [selectedGuardianId, setSelectedGuardianId] = React.useState(null);
  const [formState, setFormState] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [undoState, setUndoState] = React.useState(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);

  React.useEffect(() => {
    setCheckedInTodayIds(loadCheckedInTodayIds(flightId));
  }, [flightId]);

  const stats = React.useMemo(
    () => computeTrainingProgressStats(pairs, checkedInTodayIds),
    [pairs, checkedInTodayIds]
  );

  const queueRows = React.useMemo(
    () => filterTrainingQueueRows(pairs, { search, quickFilter, checkedInTodayIds }),
    [pairs, search, quickFilter, checkedInTodayIds]
  );

  const selectedRow = React.useMemo(() => {
    if (!selectedGuardianId) {
      return queueRows[0] ?? null;
    }
    return queueRows.find((row) => row.guardian.id === selectedGuardianId) ?? queueRows[0] ?? null;
  }, [queueRows, selectedGuardianId]);

  const effectiveGuardianId = selectedRow?.guardian?.id ?? null;

  React.useEffect(() => {
    if (selectedRow?.guardian) {
      setFormState(initialDrawerFormState(selectedRow.guardian, sessionDefault));
    } else {
      setFormState(null);
    }
  }, [selectedRow?.guardian?.id, sessionDefault, selectedRow?.guardian]);

  React.useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const persistCheckedInToday = React.useCallback(
    (ids) => {
      setCheckedInTodayIds(ids);
      saveCheckedInTodayIds(flightId, ids);
    },
    [flightId]
  );

  const advanceSelection = React.useCallback(() => {
    const index = queueRows.findIndex((row) => row.guardian.id === effectiveGuardianId);
    const next = queueRows[index + 1];
    if (next) {
      setSelectedGuardianId(next.guardian.id);
      if (isMobile) {
        setMobileDrawerOpen(true);
      }
    } else {
      setSelectedGuardianId(null);
      setSearch('');
      setMobileDrawerOpen(false);
      searchRef.current?.focus();
    }
  }, [queueRows, effectiveGuardianId, isMobile]);

  const handleCheckIn = React.useCallback(async () => {
    if (!selectedRow?.guardian || !formState || readOnly) {
      return;
    }
    const guardianId = selectedRow.guardian.id;
    const previous = initialDrawerFormState(selectedRow.guardian, sessionDefault);
    const payload = buildTrainingCheckInUpdatePayload(formState);
    const detailPatch = trainingCheckInDetailPersonPatch(formState);

    setSaving(true);
    try {
      await onBatchCheckIn(guardianId, payload, detailPatch);
      const nextIds = new Set(checkedInTodayIds);
      nextIds.add(guardianId);
      persistCheckedInToday(nextIds);
      setUndoState({
        guardianId,
        name: guardianDisplayName(selectedRow.guardian),
        previousForm: previous,
        previousDetailPatch: trainingCheckInDetailPersonPatch(previous),
      });
      advanceSelection();
    } catch {
      // Parent handler reports failure via toast.
    } finally {
      setSaving(false);
    }
  }, [
    advanceSelection,
    checkedInTodayIds,
    formState,
    onBatchCheckIn,
    persistCheckedInToday,
    readOnly,
    selectedRow?.guardian,
    sessionDefault,
  ]);

  React.useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && search) {
        event.preventDefault();
        setSearch('');
        searchRef.current?.focus();
        return;
      }

      const tag = event.target?.tagName?.toLowerCase();
      const inTextarea = tag === 'textarea';

      if (event.key === 'Enter' && effectiveGuardianId && formState && !inTextarea && !saving && !readOnly) {
        event.preventDefault();
        void handleCheckIn();
        return;
      }

      if (!effectiveGuardianId || queueRows.length === 0) {
        return;
      }
      const index = queueRows.findIndex((row) => row.guardian.id === effectiveGuardianId);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const next = queueRows[Math.min(index + 1, queueRows.length - 1)];
        if (next) {
          setSelectedGuardianId(next.guardian.id);
        }
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = queueRows[Math.max(index - 1, 0)];
        if (prev) {
          setSelectedGuardianId(prev.guardian.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [search, effectiveGuardianId, formState, queueRows, saving, readOnly, handleCheckIn]);

  async function handleUndo() {
    if (!undoState || readOnly) {
      return;
    }
    const payload = buildTrainingCheckInUpdatePayload(undoState.previousForm);
    const detailPatch = undoState.previousDetailPatch;
    setSaving(true);
    try {
      await onBatchCheckIn(undoState.guardianId, payload, detailPatch);
      const nextIds = new Set(checkedInTodayIds);
      nextIds.delete(undoState.guardianId);
      persistCheckedInToday(nextIds);
      setUndoState(null);
    } finally {
      setSaving(false);
    }
  }

  const handleSelectGuardian = (guardianId) => {
    setSelectedGuardianId(guardianId);
    if (isMobile) {
      setMobileDrawerOpen(true);
    }
  };

  const drawer = (
    <TrainingCheckInDrawer
      open={Boolean(effectiveGuardianId)}
      onClose={() => {
        setMobileDrawerOpen(false);
        if (isMobile) {
          setSelectedGuardianId(null);
        }
      }}
      guardian={selectedRow?.guardian}
      veteran={selectedRow?.veteran}
      sessionDefault={sessionDefault}
      trainingTypeOptions={trainingTypeOptions}
      formState={formState ?? initialDrawerFormState(selectedRow?.guardian, sessionDefault)}
      onFormChange={setFormState}
      onCheckIn={() => void handleCheckIn()}
      saving={saving}
      readOnly={readOnly}
    />
  );

  return (
    <Stack spacing={0} sx={{ width: '100%', minWidth: 0 }}>
      <Box sx={{ px: 2, pt: { xs: 2, md: 0 }, pb: 1 }} data-training-check-in-chrome="true">
        <Stack spacing={1.5}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1}
            sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <RosterToolbar {...rosterToolbarProps} />
            </Box>
            <FormControl size="small" sx={{ minWidth: { md: 180 }, ...TOUCH_FIELD_SX }}>
              <InputLabel id="training-session-label">Session</InputLabel>
              <Select
                labelId="training-session-label"
                label="Session"
                value={sessionDefault}
                onChange={(e) => onSessionDefaultChange(e.target.value)}
                inputProps={{ 'aria-label': 'Session' }}
              >
                {trainingTypeOptions.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>

          <TrainingProgressStrip stats={stats} flightName={flightName} flightDate={flightDate} />

          <TextField
            inputRef={searchRef}
            placeholder="Search guardian by name or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            fullWidth
            sx={TOUCH_FIELD_SX}
            inputProps={{ 'aria-label': 'Search guardians' }}
            InputProps={{
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton aria-label="Clear search" onClick={() => setSearch('')} sx={TOUCH_ICON_BUTTON_SX}>
                    <XIcon size={16} />
                  </IconButton>
                </InputAdornment>
              ) : null,
            }}
          />

          <Box role="group" aria-label="Training quick filters">
            <TrainingFilterChips
              chipCounts={stats.chipCounts}
              activeFilter={quickFilter}
              onFilterChange={setQuickFilter}
              isMobile={isMobile}
            />
          </Box>
        </Stack>
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          minHeight: { md: 420 },
          borderTop: 1,
          borderColor: 'divider',
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            width: { xs: '100%', md: '58%' },
            flexShrink: 0,
            borderRight: { md: 1 },
            borderColor: 'divider',
            overflow: 'auto',
            maxHeight: { md: 'calc(100dvh - 18rem)' },
          }}
        >
          <TrainingCheckInQueue
            rows={queueRows}
            selectedGuardianId={effectiveGuardianId}
            onSelect={handleSelectGuardian}
            readOnly={readOnly}
          />
        </Box>

        {!isMobile ? (
          <Box sx={{ width: { md: '42%' }, flex: 1, minWidth: 0, overflow: 'auto' }} aria-hidden={!effectiveGuardianId}>
            {effectiveGuardianId ? drawer : (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography color="text.secondary">Select a guardian to check in.</Typography>
              </Box>
            )}
          </Box>
        ) : (
          <Drawer
            anchor="bottom"
            open={mobileDrawerOpen && Boolean(effectiveGuardianId)}
            onClose={() => setMobileDrawerOpen(false)}
            PaperProps={{
              sx: {
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16,
                maxHeight: '85dvh',
                overflow: 'auto',
              },
            }}
          >
            {drawer}
          </Drawer>
        )}
      </Box>

      <UndoBar undoState={undoState} onUndo={() => void handleUndo()} />
    </Stack>
  );
}

export function useTrainingSessionDefault(pairs) {
  const options = React.useMemo(() => getTrainingTypeOptions(pairs), [pairs]);
  const [sessionDefault, setSessionDefault] = React.useState('Main');
  React.useEffect(() => {
    if (options.includes('Main')) {
      setSessionDefault('Main');
    } else if (options[0]) {
      setSessionDefault(options[0]);
    }
  }, [options]);
  return [sessionDefault, setSessionDefault, options];
}