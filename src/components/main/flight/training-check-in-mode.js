'use client';

import * as React from 'react';
import Link from 'next/link';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import MuiLink from '@mui/material/Link';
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
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { alpha, useTheme } from '@mui/material/styles';

import {
  rosterOutlinedSemanticChipSx,
  rosterTrainingFilterChipSx,
  rosterTrainingFilterChipSelectedSx,
  rosterTrainingQueueNameColor,
} from '@/components/main/flight/roster-accessible-chips';
import { rosterAccessiblePrimaryColor } from '@/components/main/flight/roster-accessible-primary';
import { MagnifyingGlass as MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { CheckCircle as CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { MedalMilitary as MedalMilitaryIcon } from '@phosphor-icons/react/dist/ssr/MedalMilitary';
import { User as UserIcon } from '@phosphor-icons/react/dist/ssr/User';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { paths } from '@/paths';
import { formatBusDisplay } from '@/lib/bus-display';
import { personIconColor } from '@/lib/person-icon-color';
import { formatPhoneNumber } from '@/lib/format-phone-number';
import { formatRosterBirthDate } from '@/components/main/flight/roster-format';
import { RosterFilterToggleButton } from '@/components/main/flight/roster-filter-toggle-button';
import { RosterToolbar } from '@/components/main/flight/roster-toolbar';
import { GuardianListPrintButton } from '@/components/main/flight/guardian-list-print-dialog';
import { TOUCH_FIELD_SX, TOUCH_ICON_BUTTON_SX, TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';
import { LETTERS } from '@/components/main/flight/guardian-list-range';
import {
  TRAINING_QUICK_FILTERS,
  buildTrainingCheckInUpdatePayload,
  computeTrainingProgressStats,
  filterTrainingQueueRows,
  guardianDisplayName,
  initialDrawerFormState,
  loadCheckedInTodayIds,
  loadTrainingLastNameRange,
  saveCheckedInTodayIds,
  saveTrainingLastNameRange,
  SESSION_FILTER_ALL,
  VALID_TRAINING_TYPES,
  buildSessionFilterOptions,
  trainingCheckInDetailPersonPatch,
  veteranDisplayName,
} from '@/components/main/flight/training-check-in-helpers';

const FILTER_LABELS = {
  [TRAINING_QUICK_FILTERS.NOT_TRAINED]: 'Not trained',
  [TRAINING_QUICK_FILTERS.MISSING_WAIVER]: 'Missing waiver',
  [TRAINING_QUICK_FILTERS.SEE_DOC]: 'See Medical',
  [TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY]: 'Checked in today',
};

const TRAINING_QUEUE_LISTBOX_ARIA_LABEL = 'Training check-in queue';

/**
 * When focus is on another control (select, inputs, drawer buttons, MUI menus), defer to native
 * behavior instead of global queue shortcuts. Queue row buttons remain eligible for Arrow/Enter.
 * @param {KeyboardEvent} event
 */
function shouldDeferTrainingQueueKeyShortcuts(event) {
  const target = event.target;
  if (!target || typeof target.closest !== 'function') {
    return false;
  }

  const tag = target.tagName?.toLowerCase();
  if (tag === 'select' || tag === 'textarea' || tag === 'a') {
    return true;
  }

  if (target.isContentEditable || target.closest('[contenteditable="true"]')) {
    return true;
  }

  if (tag === 'input') {
    return true;
  }

  if (tag === 'button') {
    return !target.closest(`[role="listbox"][aria-label="${TRAINING_QUEUE_LISTBOX_ARIA_LABEL}"]`);
  }

  if (target.closest(`[role="listbox"][aria-label="${TRAINING_QUEUE_LISTBOX_ARIA_LABEL}"]`)) {
    return false;
  }

  if (target.closest('[role="combobox"]')) {
    return true;
  }
  if (target.closest('[role="menu"]') || target.closest('[role="menuitem"]')) {
    return true;
  }
  if (target.closest('[role="listbox"]')) {
    return true;
  }

  return false;
}

const TRAINING_LAST_NAME_RANGE_SELECT_SX = {
  ...TOUCH_FIELD_SX,
  minWidth: { xs: 108, md: 116 },
  flexShrink: 0,
  '& .MuiSelect-select': {
    py: 0.75,
    fontSize: '0.875rem',
  },
};

function TrainingLastNameRangeSelects({ from, to, onFromChange, onToChange }) {
  const fromOptions = LETTERS.filter((letter) => letter <= to);
  const toOptions = LETTERS.filter((letter) => letter >= from);

  return (
    <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexShrink: 0 }}>
      <FormControl size="small" sx={TRAINING_LAST_NAME_RANGE_SELECT_SX}>
        <Select
          value={from}
          onChange={onFromChange}
          inputProps={{ 'aria-label': 'Last name from' }}
        >
          {fromOptions.map((letter) => (
            <MenuItem key={`from-${letter}`} value={letter}>
              {`From ${letter}`}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl size="small" sx={TRAINING_LAST_NAME_RANGE_SELECT_SX}>
        <Select
          value={to}
          onChange={onToChange}
          inputProps={{ 'aria-label': 'Last name to' }}
        >
          {toOptions.map((letter) => (
            <MenuItem key={`to-${letter}`} value={letter}>
              {`To ${letter}`}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Stack>
  );
}

const TOGGLE_GRID_SX = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 1,
};

function veteranLinkSx(theme) {
  return {
    color: rosterAccessiblePrimaryColor(theme),
    fontWeight: 600,
    textDecoration: 'none',
    '&:hover': { textDecoration: 'underline' },
  };
}

function GuardianRoleIcon() {
  const theme = useTheme();
  return (
    <Tooltip title="Guardian">
      <span style={{ display: 'flex', flexShrink: 0 }} aria-label="Guardian">
        <UserIcon size={16} weight="regular" color={personIconColor(theme, 'guardian')} aria-hidden />
      </span>
    </Tooltip>
  );
}

function VeteranRoleIcon({ size = 18 }) {
  const theme = useTheme();
  return (
    <Tooltip title="Veteran">
      <span style={{ display: 'flex', flexShrink: 0 }} aria-label="Veteran">
        <MedalMilitaryIcon size={size} weight="fill" color={personIconColor(theme, 'veteran')} aria-hidden />
      </span>
    </Tooltip>
  );
}

const CHECK_IN_BUTTON_SX = {
  ...TOUCH_TARGET_SX,
  '--Button-minHeight': { xs: '44px', md: '48px' },
  minHeight: { xs: 44, md: 48 },
};

function TrainingProgressStrip({ stats }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { total, trained, waivers, seeDoc, checkedInToday, percent } = stats;
  const trackBg = alpha(theme.palette.success.main, isDark ? 0.18 : 0.12);
  return (
    <Stack spacing={0.75} sx={{ width: '100%' }} aria-live="polite">
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
        {`${trained} of ${total} trained · ${waivers} waivers · ${seeDoc} See Medical · ${checkedInToday ?? 0} checked in today`}
      </Typography>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <LinearProgress
          variant="determinate"
          value={percent}
          aria-label="Training progress"
          sx={{
            flex: 1,
            height: 10,
            borderRadius: 1,
            bgcolor: trackBg,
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
  const theme = useTheme();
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
    pills.push({ key: 'see', label: 'See Medical', color: 'info' });
  }
  return (
    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
      {pills.map((pill) => (
        <Chip
          key={pill.key}
          size="small"
          label={pill.label}
          variant="outlined"
          sx={
            pill.color === 'default' ? undefined : rosterOutlinedSemanticChipSx(theme, pill.color)
          }
        />
      ))}
    </Stack>
  );
}

function TrainingCheckInQueue({ rows, selectedGuardianId, onSelect, readOnly }) {
  const theme = useTheme();
  return (
    <Box
      component="ul"
      role="listbox"
      aria-label={TRAINING_QUEUE_LISTBOX_ARIA_LABEL}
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
                  <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minWidth: 0 }}>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 700,
                        color: rosterTrainingQueueNameColor(theme, selected),
                        minWidth: 0,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {guardianDisplayName(guardian)}
                    </Typography>
                    <GuardianRoleIcon />
                  </Stack>
                  {veteranLine ? (
                    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minWidth: 0 }}>
                      <VeteranRoleIcon size={16} />
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
                      >
                        {veteranLine}
                      </Typography>
                    </Stack>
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
  onClose,
  guardian,
  veteran,
  trainingTypeOptions,
  formState,
  onFormChange,
  onCheckIn,
  saving,
  readOnly,
  isMobile,
  undoState,
  onUndo,
  bodyScrollRef,
}) {
  const theme = useTheme();
  if (!guardian) {
    return null;
  }

  const veteranMeta = veteran
    ? [veteran.group, veteran.bus ? formatBusDisplay(veteran.bus) : null].filter(Boolean).join(' · ')
    : '';

  const setToggleField = (key, value) => {
    onFormChange({ ...formState, [key]: value });
  };

  const trainedLabel = `Trained (${(formState.trainingType || 'Main').trim() || 'Main'})`;

  const toggleButtons = [
    { key: 'trained', label: trainedLabel },
    { key: 'waiver', label: 'Waiver Signed' },
    { key: 'seeDoc', label: 'See Medical' },
    { key: 'paid', label: 'Paid' },
  ];

  const checkInLabel = saving ? 'Saving…' : isMobile ? 'Check in & Next' : 'Check in & Next (Enter ↵)';

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}
      aria-label="Training check-in drawer"
    >
      <Box ref={bodyScrollRef} sx={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', p: 2 }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 0.25 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: rosterAccessiblePrimaryColor(theme) }}>
                  {guardianDisplayName(guardian)}
                </Typography>
                <GuardianRoleIcon />
              </Stack>
              {veteran ? (
                <Stack
                  direction="row"
                  spacing={0.75}
                  alignItems="center"
                  sx={{ flexWrap: 'wrap', rowGap: 0.25, mt: 0.25, minWidth: 0 }}
                >
                  <VeteranRoleIcon />
                  <Typography variant="body2" color="text.secondary" component="span" sx={{ minWidth: 0 }}>
                    <MuiLink component={Link} href={paths.main.veterans.details(veteran.id)} sx={veteranLinkSx(theme)}>
                      {veteranDisplayName(veteran)}
                    </MuiLink>
                    {veteranMeta ? ` · ${veteranMeta}` : ''}
                  </Typography>
                </Stack>
              ) : null}
              <Typography variant="body2" color="text.secondary">
                DOB: {formatRosterBirthDate(guardian.birth_date)}
              </Typography>
            </Box>
            {isMobile ? (
              <IconButton aria-label="Close check-in drawer" onClick={onClose} sx={TOUCH_ICON_BUTTON_SX}>
                <XIcon size={20} />
              </IconButton>
            ) : null}
          </Stack>

          <Stack direction="row" spacing={1.5}>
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

          <Box sx={TOGGLE_GRID_SX}>
            {toggleButtons.map(({ key, label }) => (
              <RosterFilterToggleButton
                key={key}
                active={Boolean(formState[key])}
                onChange={(next) => setToggleField(key, next)}
                aria-label={label}
                density="drawer"
                disabled={readOnly || saving}
              >
                {label}
              </RosterFilterToggleButton>
            ))}
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1.6fr' },
              gap: 1.5,
              alignItems: 'start',
            }}
          >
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
          </Box>
        </Stack>
      </Box>

      <Box
        sx={{
          flexShrink: 0,
          bgcolor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ px: 2, pt: 2, pb: undoState ? 1 : 2 }}>
          <Button
            variant="contained"
            fullWidth
            onClick={onCheckIn}
            disabled={readOnly || saving}
            sx={CHECK_IN_BUTTON_SX}
          >
            {checkInLabel}
          </Button>
        </Box>
        <UndoBar undoState={undoState} onUndo={onUndo} />
      </Box>
    </Box>
  );
}

function TrainingFilterChips({ chipCounts, activeFilter, onFilterChange, isMobile }) {
  const order = [
    TRAINING_QUICK_FILTERS.NOT_TRAINED,
    TRAINING_QUICK_FILTERS.MISSING_WAIVER,
    TRAINING_QUICK_FILTERS.SEE_DOC,
    TRAINING_QUICK_FILTERS.CHECKED_IN_TODAY,
  ];
  const visibleOnMobile = [TRAINING_QUICK_FILTERS.NOT_TRAINED, TRAINING_QUICK_FILTERS.SEE_DOC];
  const overflowOnMobile = order.filter((key) => !visibleOnMobile.includes(key));
  const [anchor, setAnchor] = React.useState(null);

  const theme = useTheme();

  const renderChip = (filterKey, { small = false } = {}) => {
    const isActive = activeFilter === filterKey;
    return (
      <Chip
        key={filterKey}
        size={small ? 'small' : 'medium'}
        label={`${FILTER_LABELS[filterKey]} (${chipCounts[filterKey] ?? 0})`}
        clickable
        color={isActive ? 'primary' : 'default'}
        variant={isActive ? 'filled' : 'outlined'}
        onClick={() => onFilterChange(isActive ? null : filterKey)}
        sx={{
          flexShrink: 0,
          maxWidth: '100%',
          ...(isActive ? rosterTrainingFilterChipSelectedSx(theme) : rosterTrainingFilterChipSx(theme)),
        }}
      />
    );
  };

  if (isMobile) {
    return (
      <Stack
        direction="row"
        spacing={0.75}
        useFlexGap
        sx={{ flexWrap: 'wrap', alignItems: 'center', width: '100%', minWidth: 0 }}
      >
        {visibleOnMobile.map((key) => renderChip(key, { small: true }))}
        <Chip
          size="small"
          label={`+${overflowOnMobile.length} more`}
          variant="outlined"
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-haspopup="true"
          aria-expanded={Boolean(anchor)}
          sx={{ flexShrink: 0 }}
        />
        <Popover
          open={Boolean(anchor)}
          anchorEl={anchor}
          onClose={() => setAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        >
          <Stack spacing={1} sx={{ p: 1.5, maxWidth: 280 }}>
            {overflowOnMobile.map((key) => renderChip(key, { small: true }))}
          </Stack>
        </Popover>
      </Stack>
    );
  }

  return (
    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', minWidth: 0 }}>
      {order.map((key) => renderChip(key))}
    </Stack>
  );
}

function UndoBar({ undoState, onUndo }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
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
        bgcolor: alpha(theme.palette.success.main, isDark ? 0.18 : 0.12),
        borderTop: 1,
        borderColor: 'divider',
      }}
      role="status"
    >
      <CheckCircleIcon size={18} weight="fill" color="var(--mui-palette-success-main)" />
      <Typography variant="body2" sx={{ flex: 1 }}>
        Saved ✓ {undoState.name}
      </Typography>
      <Button
        size="small"
        onClick={onUndo}
        sx={{
          minHeight: { xs: 44, md: 'auto' },
          minWidth: { xs: 44, md: 'auto' },
        }}
      >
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
  sessionFilter,
  onSessionFilterChange,
  sessionOptions,
  trainingTypeOptions,
  onBatchCheckIn,
  rosterToolbarProps,
  mainNavHeightPx = 0,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const searchRef = React.useRef(null);
  const drawerScrollRef = React.useRef(null);

  const [search, setSearch] = React.useState('');
  const [quickFilter, setQuickFilter] = React.useState(TRAINING_QUICK_FILTERS.NOT_TRAINED);
  const [lastNameRange, setLastNameRange] = React.useState(() => loadTrainingLastNameRange());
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
    () =>
      computeTrainingProgressStats(pairs, checkedInTodayIds, {
        from: lastNameRange.from,
        to: lastNameRange.to,
      }),
    [pairs, checkedInTodayIds, lastNameRange.from, lastNameRange.to]
  );

  const queueRows = React.useMemo(
    () =>
      filterTrainingQueueRows(pairs, {
        search,
        quickFilter,
        checkedInTodayIds,
        from: lastNameRange.from,
        to: lastNameRange.to,
      }),
    [pairs, search, quickFilter, checkedInTodayIds, lastNameRange.from, lastNameRange.to]
  );

  const handleLastNameFromChange = React.useCallback((event) => {
    const next = { from: event.target.value, to: lastNameRange.to };
    setLastNameRange(next);
    saveTrainingLastNameRange(next);
  }, [lastNameRange.to]);

  const handleLastNameToChange = React.useCallback((event) => {
    const next = { from: lastNameRange.from, to: event.target.value };
    setLastNameRange(next);
    saveTrainingLastNameRange(next);
  }, [lastNameRange.from]);

  const selectedRow = React.useMemo(() => {
    if (!selectedGuardianId) {
      return queueRows[0] ?? null;
    }
    return queueRows.find((row) => row.guardian.id === selectedGuardianId) ?? queueRows[0] ?? null;
  }, [queueRows, selectedGuardianId]);

  const effectiveGuardianId = selectedRow?.guardian?.id ?? null;

  React.useEffect(() => {
    if (selectedRow?.guardian) {
      setFormState(initialDrawerFormState(selectedRow.guardian, sessionFilter));
    } else {
      setFormState(null);
    }
  }, [selectedRow?.guardian?.id, sessionFilter, selectedRow?.guardian]);

  React.useEffect(() => {
    const el = drawerScrollRef.current;
    if (!el) {
      return;
    }
    if (typeof el.scrollTo === 'function') {
      el.scrollTo(0, 0);
    } else {
      el.scrollTop = 0;
    }
  }, [effectiveGuardianId]);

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
    const previous = initialDrawerFormState(selectedRow.guardian, sessionFilter);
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
    sessionFilter,
  ]);

  React.useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && search) {
        event.preventDefault();
        setSearch('');
        searchRef.current?.focus();
        return;
      }

      if (shouldDeferTrainingQueueKeyShortcuts(event)) {
        return;
      }

      if (event.key === 'Enter' && effectiveGuardianId && formState && !saving && !readOnly) {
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

  const handleUndo = React.useCallback(async () => {
    if (!undoState || readOnly) {
      return;
    }
    const payload = buildTrainingCheckInUpdatePayload(undoState.previousForm);
    const { guardianId } = undoState;
    setSaving(true);
    try {
      await onBatchCheckIn(guardianId, payload, undoState.previousDetailPatch);
      const nextIds = new Set(checkedInTodayIds);
      nextIds.delete(guardianId);
      persistCheckedInToday(nextIds);
      setUndoState(null);
      setSelectedGuardianId(guardianId);
      if (isMobile) {
        setMobileDrawerOpen(true);
      }
    } catch {
      // Parent handler reports failure via toast.
    } finally {
      setSaving(false);
    }
  }, [checkedInTodayIds, isMobile, onBatchCheckIn, persistCheckedInToday, readOnly, undoState]);

  const handleSelectGuardian = (guardianId) => {
    setSelectedGuardianId(guardianId);
    if (isMobile) {
      setMobileDrawerOpen(true);
    }
  };

  const drawer = (
    <TrainingCheckInDrawer
      onClose={() => {
        setMobileDrawerOpen(false);
        if (isMobile) {
          setSelectedGuardianId(null);
        }
      }}
      guardian={selectedRow?.guardian}
      veteran={selectedRow?.veteran}
      trainingTypeOptions={trainingTypeOptions}
      formState={formState ?? initialDrawerFormState(selectedRow?.guardian, sessionFilter)}
      onFormChange={setFormState}
      onCheckIn={() => void handleCheckIn()}
      saving={saving}
      readOnly={readOnly}
      isMobile={isMobile}
      undoState={undoState}
      onUndo={() => void handleUndo()}
      bodyScrollRef={drawerScrollRef}
    />
  );

  const searchField = (
    <TextField
      inputRef={searchRef}
      placeholder="Search guardian by name or phone…"
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      size="small"
      sx={{ ...TOUCH_FIELD_SX, flex: 1, minWidth: 0, width: '100%' }}
      slotProps={{
        htmlInput: { 'aria-label': 'Search guardians' },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <MagnifyingGlassIcon size={18} />
            </InputAdornment>
          ),
          endAdornment: search ? (
            <InputAdornment position="end">
              <IconButton aria-label="Clear search" onClick={() => setSearch('')} sx={TOUCH_ICON_BUTTON_SX}>
                <XIcon size={16} />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
    />
  );

  return (
    <Stack
      spacing={0}
      sx={{
        width: '100%',
        minWidth: 0,
        height: '100%',
        flex: '1 1 auto',
        minHeight: 0,
        overflow: { xs: 'visible', md: 'hidden' },
      }}
    >
      <Box
        data-training-check-in-chrome="true"
        sx={{
          flexShrink: 0,
          px: 2,
          pt: { xs: 1.5, md: 1 },
          pb: 1,
          ...(isMobile
            ? {
                position: 'sticky',
                top: `${mainNavHeightPx}px`,
                zIndex: 5,
                bgcolor: 'background.paper',
                borderBottom: 1,
                borderColor: 'divider',
              }
            : {}),
        }}
      >
        <Stack spacing={1.25}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap' }}
          >
            <Box sx={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
              <RosterToolbar {...rosterToolbarProps} trainingToolbarMode />
            </Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
              <FormControl size="small" sx={{ minWidth: { xs: 140, md: 180 }, flexShrink: 0, ...TOUCH_FIELD_SX }}>
                <InputLabel id="training-session-label">Session</InputLabel>
                <Select
                  labelId="training-session-label"
                  label="Session"
                  value={sessionFilter}
                  onChange={(e) => onSessionFilterChange(e.target.value)}
                  inputProps={{ 'aria-label': 'Session' }}
                >
                  {sessionOptions.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type === SESSION_FILTER_ALL ? 'All sessions' : type}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {!isMobile ? (
                <GuardianListPrintButton
                  pairs={pairs}
                  flightName={flightName}
                  flightDate={flightDate}
                  buttonSx={{ ...TOUCH_TARGET_SX, whiteSpace: 'nowrap' }}
                />
              ) : null}
            </Stack>
          </Stack>

          <TrainingProgressStrip stats={stats} />

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1}
            sx={{ alignItems: { md: 'center' }, width: '100%', minWidth: 0 }}
          >
            {searchField}
            <Box role="group" aria-label="Training quick filters" sx={{ minWidth: 0, flexShrink: { md: 0 } }}>
              <TrainingFilterChips
                chipCounts={stats.chipCounts}
                activeFilter={quickFilter}
                onFilterChange={setQuickFilter}
                isMobile={isMobile}
              />
            </Box>
          </Stack>

          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            role="group"
            aria-label="Last name"
            sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Last name
            </Typography>
            <TrainingLastNameRangeSelects
              from={lastNameRange.from}
              to={lastNameRange.to}
              onFromChange={handleLastNameFromChange}
              onToChange={handleLastNameToChange}
            />
          </Stack>
        </Stack>
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          flex: '1 1 auto',
          minHeight: 0,
          borderTop: 1,
          borderColor: 'divider',
          minWidth: 0,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            width: { xs: '100%', md: '58%' },
            flexShrink: 0,
            borderRight: { md: 1 },
            borderColor: 'divider',
            overflowY: 'auto',
            minHeight: 0,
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
          <Box
            sx={{
              width: { md: '42%' },
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
            aria-hidden={!effectiveGuardianId}
          >
            {effectiveGuardianId ? (
              drawer
            ) : (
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
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              },
            }}
          >
            {drawer}
          </Drawer>
        )}
      </Box>
    </Stack>
  );
}

export function useTrainingSessionFilter(pairs) {
  const sessionOptions = React.useMemo(() => buildSessionFilterOptions(), []);
  const [sessionFilter, setSessionFilter] = React.useState(SESSION_FILTER_ALL);
  return {
    sessionFilter,
    setSessionFilter,
    sessionOptions,
    drawerTrainingTypeOptions: VALID_TRAINING_TYPES,
  };
}