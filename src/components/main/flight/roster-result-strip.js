'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { alpha, useTheme } from '@mui/material/styles';

import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { formatBusDisplay } from '@/lib/bus-display';
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

function chipToneSx(theme, tone) {
  const isDark = theme.palette.mode === 'dark';
  if (tone === 'accent') {
    return {
      bgcolor: alpha(theme.palette.primary.main, isDark ? 0.18 : 0.08),
      borderColor: alpha(theme.palette.primary.main, isDark ? 0.4 : 0.28),
      color: isDark ? theme.palette.primary.light : theme.palette.primary.main,
      '&:hover': {
        bgcolor: alpha(theme.palette.primary.main, isDark ? 0.24 : 0.12),
        borderColor: alpha(theme.palette.primary.main, isDark ? 0.48 : 0.36),
      },
    };
  }
  return {
    bgcolor: theme.palette.action.selected,
    borderColor: theme.palette.divider,
    color: 'text.primary',
    '&:hover': {
      bgcolor: theme.palette.action.hover,
      borderColor: theme.palette.divider,
    },
  };
}

const STATUS_LABELS = {
  ok: 'OK only',
  nofly: 'No Fly',
  issues: 'Issues only',
};

export function RemovableFilterChip({ label, onRemove, tone = 'neutral' }) {
  const theme = useTheme();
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
        ...chipToneSx(theme, tone),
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
  mailCallVeteransFocus,
  onMailCallVeteransFocusClear,
  issueTypeFilter,
  issueTypeLabel,
  onIssueTypeClear,
  showIssueTypeChip = true,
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
  if (activityPreset === ACTIVITY_PRESETS.MAIL_CALL && !mailCallVeteransFocus) {
    chips.push({
      key: 'mail-veterans-focus',
      label: 'Guardians shown',
      onRemove: onMailCallVeteransFocusClear,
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
  if (showIssueTypeChip && issueTypeFilter && issueTypeFilter !== 'all' && issueTypeLabel) {
    chips.push({
      key: 'issue-type',
      label: `Issue: ${issueTypeLabel}`,
      onRemove: onIssueTypeClear,
      tone: 'neutral',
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
  mailCallVeteransFocus,
  onMailCallVeteransFocusClear,
  issueTypeFilter,
  issueTypeLabel,
  onIssueTypeClear,
  showIssueTypeChip = true,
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
    mailCallVeteransFocus,
    onMailCallVeteransFocusClear,
    issueTypeFilter,
    issueTypeLabel,
    onIssueTypeClear,
    showIssueTypeChip,
  });

  const showingLabel = hasActiveFilters
    ? `Showing ${filteredCount} of ${totalCount} pairs`
    : `Showing all ${totalCount} pairs`;

  const showClearAll =
    chips.length > 0 ||
    nameFilter.trim() !== '' ||
    (issueTypeFilter && issueTypeFilter !== 'all');

  const clearAllControl = showClearAll ? (
    <Link
      component="button"
      type="button"
      variant="body2"
      onClick={onClearAll}
      sx={{
        whiteSpace: 'nowrap',
        flexShrink: 0,
        alignSelf: 'center',
        ...(isMobile ? { minHeight: 44, display: 'inline-flex', alignItems: 'center' } : TOUCH_TARGET_SX),
      }}
    >
      Clear all
    </Link>
  ) : null;

  const chipsAndClear = (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1,
        flex: 1,
        minWidth: 0,
        width: isMobile ? '100%' : 'auto',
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
      {clearAllControl}
    </Stack>
  );

  const showingRow = (
    <Typography
      variant="body2"
      component="span"
      sx={{
        fontSize: '0.875rem',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        alignSelf: 'center',
        width: isMobile ? '100%' : 'auto',
        textAlign: isMobile ? 'left' : 'right',
      }}
    >
      {showingLabel}
    </Typography>
  );

  return (
    <Box
      sx={{
        mt: 1.5,
        minHeight: 42,
        display: 'flex',
        alignItems: 'center',
        width: '100%',
      }}
    >
      {isMobile ? (
        <Stack spacing={0.75} sx={{ width: '100%' }}>
          {chipsAndClear}
          {showingRow}
        </Stack>
      ) : (
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            width: '100%',
            justifyContent: 'space-between',
          }}
        >
          {chipsAndClear}
          {showingRow}
        </Stack>
      )}
    </Box>
  );
}