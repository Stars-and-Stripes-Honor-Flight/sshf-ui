'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import { formatBusDisplay } from '@/lib/bus-display';
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

const STATUS_LABELS = {
  ok: 'OK only',
  nofly: 'No Fly',
  issues: 'Issues only',
};

export function RemovableFilterChip({ label, onRemove }) {
  return (
    <Button
      type="button"
      variant="outlined"
      size="small"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      sx={{
        textTransform: 'none',
        borderRadius: '8px',
        py: 0.25,
        minHeight: { xs: 44, md: 32 },
        fontSize: '0.875rem',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        maxWidth: { xs: 'min(100%, 280px)', md: 'none' },
        ...TOUCH_TARGET_SX,
      }}
    >
      {`${label} ×`}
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
  /** @type {{ key: string, label: string, onRemove: () => void }[]} */
  const chips = [];

  if (busFilter !== 'all') {
    chips.push({
      key: 'bus',
      label: `Bus: ${formatBusDisplay(busFilter)}`,
      onRemove: onBusFilterClear,
    });
  }
  if (crewFilter !== 'all') {
    const crewLabel = crewFilter === 'any' ? 'Any crew' : crewFilter;
    chips.push({
      key: 'crew',
      label: `Crew: ${crewLabel}`,
      onRemove: onCrewFilterClear,
    });
  }
  if (assignedCallerFilter !== 'all') {
    chips.push({
      key: 'caller',
      label: `Caller: ${assignedCallerFilter}`,
      onRemove: onCallerFilterClear,
    });
  }
  if (showPlaneFilter && planeFilter !== 'all') {
    chips.push({
      key: 'plane',
      label: `Plane: ${planeFilter}`,
      onRemove: onPlaneFilterClear,
    });
  }
  if (statusFilter === 'ok' || statusFilter === 'nofly') {
    chips.push({
      key: 'status',
      label: `Status: ${STATUS_LABELS[statusFilter]}`,
      onRemove: onStatusFilterClear,
    });
  }
  if (noGuardianOnly) {
    chips.push({
      key: 'no-guardian',
      label: 'No guardian',
      onRemove: onNoGuardianClear,
    });
  }
  if (activityPreset === ACTIVITY_PRESETS.TRAINING && trainingTypeFilter.length > 0) {
    chips.push({
      key: 'training-type',
      label: `Training: ${trainingTypeFilter.join(', ')}`,
      onRemove: onTrainingTypeClear,
    });
  }
  if (activityPreset === ACTIVITY_PRESETS.TRAINING && !trainingGuardiansFocus) {
    chips.push({
      key: 'guardians-focus',
      label: 'Veterans focus',
      onRemove: onGuardiansFocusClear,
    });
  }
  if (activityPreset === ACTIVITY_PRESETS.MAIL_CALL && missingMailOnly) {
    chips.push({
      key: 'missing-mail',
      label: 'Missing mail only',
      onRemove: onMissingMailClear,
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

  return (
    <Box
      sx={{
        minHeight: 42,
        display: 'flex',
        alignItems: 'center',
        width: '100%',
      }}
    >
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
        <Stack
          direction="row"
          spacing={1}
          sx={{
            flexWrap: { xs: 'nowrap', md: 'wrap' },
            gap: 1,
            flex: 1,
            minWidth: 0,
            overflowX: { xs: 'auto', md: 'visible' },
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {hasActiveFilters
            ? chips.map((chip) => (
                <RemovableFilterChip key={chip.key} label={chip.label} onRemove={chip.onRemove} />
              ))
            : null}
          {showClearAll && !isMobile ? (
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

        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
          <Typography variant="body2" component="span" sx={{ fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
            {showingLabel}
          </Typography>
          {showClearAll && isMobile ? (
            <>
              <Typography variant="body2" component="span" aria-hidden="true">
                {' · '}
              </Typography>
              <Button onClick={onClearAll} sx={{ minHeight: 44, whiteSpace: 'nowrap' }}>
                Clear
              </Button>
            </>
          ) : null}
        </Stack>
      </Stack>
    </Box>
  );
}