'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import { CheckCircle as CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { Circle as CircleIcon } from '@phosphor-icons/react/dist/ssr/Circle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { formatBusDisplay } from '@/lib/bus-display';
import { TOUCH_TARGET_SX } from '@/components/main/flight/roster-touch-targets';

export function RemovableFilterChip({ label, onRemove }) {
  return (
    <Button
      type="button"
      variant="outlined"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      sx={{ textTransform: 'none', borderRadius: 4, py: 0.25, ...TOUCH_TARGET_SX }}
    >
      {`${label} ×`}
    </Button>
  );
}

export function RosterActiveFilterChips({
  busFilter,
  onBusFilterClear,
  crewFilter,
  onCrewFilterClear,
  assignedCallerFilter,
  onCallerFilterClear,
}) {
  const chips = [];

  if (busFilter !== 'all') {
    chips.push({
      key: 'bus',
      label: `Bus: ${formatBusDisplay(busFilter)}`,
      onRemove: onBusFilterClear,
    });
  }
  if (crewFilter !== 'all') {
    const crew = crewFilter === 'any' ? 'Any crew' : crewFilter;
    chips.push({
      key: 'crew',
      label: `Crew: ${crew}`,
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

  if (chips.length === 0) {
    return null;
  }

  return (
    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
      {chips.map((chip) => (
        <RemovableFilterChip key={chip.key} label={chip.label} onRemove={chip.onRemove} />
      ))}
    </Stack>
  );
}

export function RosterResultStrip({
  filteredCount,
  totalCount,
  hasActiveFilters = true,
  onClear,
  noGuardianOnly,
  onNoGuardianToggle,
  busFilter,
  onBusFilterClear,
  crewFilter,
  onCrewFilterClear,
  assignedCallerFilter,
  onCallerFilterClear,
}) {
  const showingLabel =
    hasActiveFilters && totalCount != null && totalCount !== filteredCount
      ? `Showing ${filteredCount} of ${totalCount}`
      : `Showing ${filteredCount}`;

  return (
    <Stack spacing={1} sx={{ minWidth: 0 }}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={{ xs: 1, md: 0 }}
        sx={{
          alignItems: { md: 'center' },
          columnGap: { md: 1 },
          rowGap: 1,
          flexWrap: { md: 'nowrap' },
        }}
      >
        {/* Reads as an OFF toggle until pressed: empty circle + outline, then check + fill. */}
        <Chip
          label="No guardian"
          clickable
          component="button"
          type="button"
          icon={noGuardianOnly ? <CheckCircleIcon weight="fill" /> : <CircleIcon />}
          color={noGuardianOnly ? 'primary' : 'default'}
          variant={noGuardianOnly ? 'filled' : 'outlined'}
          aria-pressed={noGuardianOnly}
          title="Show only veterans with no guardian"
          onClick={onNoGuardianToggle}
          sx={{
            alignSelf: 'flex-start',
            borderRadius: '8px',
            fontSize: '0.875rem',
            flexShrink: 0,
            ...(!noGuardianOnly && { borderColor: 'divider' }),
            '& .MuiChip-label': { fontSize: '0.875rem' },
            ...TOUCH_TARGET_SX,
          }}
        />

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'nowrap', gap: 1, flexShrink: 0 }}>
          <Typography variant="body2" component="span" sx={{ fontSize: '0.875rem' }}>
            {showingLabel}
          </Typography>
          <Typography variant="body2" component="span" aria-hidden="true" sx={{ fontSize: '0.875rem' }}>
            {'\u00b7'}
          </Typography>
          <Button onClick={onClear} disabled={!hasActiveFilters} sx={TOUCH_TARGET_SX}>
            Clear
          </Button>
        </Stack>
      </Stack>

      <RosterActiveFilterChips
        busFilter={busFilter}
        onBusFilterClear={onBusFilterClear}
        crewFilter={crewFilter}
        onCrewFilterClear={onCrewFilterClear}
        assignedCallerFilter={assignedCallerFilter}
        onCallerFilterClear={onCallerFilterClear}
      />
    </Stack>
  );
}
