'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { formatBusDisplay } from '@/lib/bus-display';
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const CHIP_TONE_SX = {
  accent: {
    bgcolor: '#f0f6ff',
    borderColor: '#bfdbfe',
    color: '#0052cc',
    '&:hover': {
      bgcolor: '#e0edff',
      borderColor: '#93c5fd',
    },
  },
  neutral: {
    bgcolor: '#f3f4f6',
    borderColor: '#e5e7eb',
    color: 'text.primary',
    '&:hover': {
      bgcolor: '#e5e7eb',
      borderColor: '#d1d5db',
    },
  },
};

const STATUS_LABELS = {
  ok: 'OK only',
  nofly: 'No Fly',
  issues: 'Issues only',
};

export function RemovableFilterChip({ label, onRemove, tone = 'neutral' }) {
  return (
    <Button
      type="button"
      variant="outlined"
      size="small"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      endIcon={<XIcon size={14} aria-hidden />}
      sx={{
        textTransform: 'none',
        borderRadius: '999px',
        py: 0,
        px: 1.25,
        minHeight: 'unset',
        height: { xs: 28, md: 26 },
        fontSize: '0.75rem',
        fontWeight: 500,
        whiteSpace: 'nowrap',
        flexShrink: 0,
        lineHeight: 1,
        '& .MuiButton-endIcon': {
          marginLeft: 0.5,
          marginRight: 0,
        },
        ...CHIP_TONE_SX[tone],
      }}
    >
      {label}
    </Button>
  );
}

function buildActiveChips({
  busFilter,
  onBusFilterClear,
  crewFilter,
  onCrewFilterClear,
  assignedCallerFilter,
  onCallerFilterClear,
  planeFilter,
  onPlaneFilterClear,
  showPlaneFilter,
  statusFilter,
  onStatusFilterClear,
  noGuardianOnly,
  onNoGuardianClear,
  activityPreset,
  trainingTypeFilter,
  onTrainingTypeClear,
  missingMailOnly,
  onMissingMailClear,
  trainingGuardiansFocus,
  onGuardiansFocusClear,
}) {
  /** @type {{ key: string, label: string, onRemove: () => void, tone: 'accent' | 'neutral' }[]} */
  const chips = [];

  if (busFilter !== 'all') {
    chips.push({
      key: 'bus',
      label: `Bus: ${formatBusDisplay(busFilter)}`,
      onRemove: onBusFilterClear,
      tone: 'accent',
    });
  }
  if (crewFilter !== 'all') {
    const crewLabel = crewFilter === 'any' ? 'Any crew' : crewFilter;
    chips.push({
      key: 'crew',
      label: `Crew: ${crewLabel}`,
      onRemove: onCrewFilterClear,
      tone: 'neutral',
    });
  }
  if (assignedCallerFilter !== 'all') {
    chips.push({
      key: 'caller',
      label: `Caller: ${assignedCallerFilter}`,
      onRemove: onCallerFilterClear,
      tone: 'neutral',
    });
  }
  if (showPlaneFilter && planeFilter !== 'all') {
    chips.push({
      key: 'plane',
      label: `Plane: ${planeFilter}`,
      onRemove: onPlaneFilterClear,
      tone: 'neutral',
    });
  }
  if (statusFilter === 'ok' || statusFilter === 'nofly') {
    chips.push({
      key: 'status',
      label: `Status: ${STATUS_LABELS[statusFilter]}`,
      onRemove: onStatusFilterClear,
      tone: 'neutral',
    });
  }
  if (noGuardianOnly) {
    chips.push({
      key: 'no-guardian',
      label: 'No guardian',
      onRemove: onNoGuardianClear,
      tone: 'accent',
    });
  }
  if (activityPreset === ACTIVITY_PRESETS.TRAINING && trainingTypeFilter.length > 0) {
    chips.push({
      key: 'training-type',
      label: `Training: ${trainingTypeFilter.join(', ')}`,
      onRemove: onTrainingTypeClear,
      tone: 'accent',
    });
  }
  if (activityPreset === ACTIVITY_PRESETS.TRAINING && !trainingGuardiansFocus) {
    chips.push({
      key: 'guardians-focus',
      label: 'Veterans focus',
      onRemove: onGuardiansFocusClear,
      tone: 'accent',
    });
  }
  if (activityPreset === ACTIVITY_PRESETS.MAIL_CALL && missingMailOnly) {
    chips.push({
      key: 'missing-mail',
      label: 'Missing mail only',
      onRemove: onMissingMailClear,
      tone: 'accent',
    });
  }

  return chips;
}

export function RosterResultStrip({
  filteredCount,
  totalCount,
  hasActiveFilters,
  nameFilter = '',
  onClearAll,
  busFilter,
  onBusFilterClear,
  crewFilter,
  onCrewFilterClear,
  assignedCallerFilter,
  onCallerFilterClear,
  planeFilter,
  onPlaneFilterClear,
  showPlaneFilter,
  statusFilter,
  onStatusFilterClear,
  noGuardianOnly,
  onNoGuardianClear,
  activityPreset,
  trainingTypeFilter,
  onTrainingTypeClear,
  missingMailOnly,
  onMissingMailClear,
  trainingGuardiansFocus,
  onGuardiansFocusClear,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const chips = buildActiveChips({
    busFilter,
    onBusFilterClear,
    crewFilter,
    onCrewFilterClear,
    assignedCallerFilter,
    onCallerFilterClear,
    planeFilter,
    onPlaneFilterClear,
    showPlaneFilter,
    statusFilter,
    onStatusFilterClear,
    noGuardianOnly,
    onNoGuardianClear,
    activityPreset,
    trainingTypeFilter,
    onTrainingTypeClear,
    missingMailOnly,
    onMissingMailClear,
    trainingGuardiansFocus,
    onGuardiansFocusClear,
  });

  const showingLabel = hasActiveFilters
    ? `Showing ${filteredCount} of ${totalCount} pairs`
    : `Showing all ${totalCount} pairs`;

  const showClearAll = chips.length > 0 || nameFilter.trim() !== '';

  const chipRow =
    chips.length > 0 ? (
      <Stack
        direction="row"
        spacing={0.75}
        sx={{
          flexWrap: 'wrap',
          gap: 0.75,
          width: '100%',
          minWidth: 0,
        }}
      >
        {chips.map((chip) => (
          <RemovableFilterChip
            key={chip.key}
            label={chip.label}
            onRemove={chip.onRemove}
            tone={chip.tone}
          />
        ))}
      </Stack>
    ) : null;

  const showingRow = (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{
        alignItems: 'center',
        flexShrink: 0,
        flexWrap: 'wrap',
        justifyContent: isMobile ? 'flex-start' : 'flex-end',
        width: isMobile ? '100%' : 'auto',
      }}
    >
      <Typography variant="body2" component="span" sx={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
        {showingLabel}
      </Typography>
      {showClearAll && isMobile ? (
        <>
          <Typography variant="body2" component="span" aria-hidden="true">
            {' · '}
          </Typography>
          <Button onClick={onClearAll} sx={{ minHeight: 44, whiteSpace: 'nowrap', p: 0, minWidth: 0 }}>
            Clear
          </Button>
        </>
      ) : null}
    </Stack>
  );

  return (
    <Box
      sx={{
        minHeight: 42,
        display: 'flex',
        alignItems: 'center',
        width: '100%',
      }}
    >
      {isMobile ? (
        <Stack spacing={0.75} sx={{ width: '100%' }}>
          {chipRow}
          {showingRow}
        </Stack>
      ) : (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            width: '100%',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75, flex: 1, minWidth: 0 }}>
            {chipRow}
            {showClearAll ? (
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={onClearAll}
                sx={{ whiteSpace: 'nowrap', ...TOUCH_TARGET_SX }}
              >
                Clear all
              </Link>
            ) : null}
          </Stack>
          {showingRow}
        </Stack>
      )}
    </Box>
  );
}