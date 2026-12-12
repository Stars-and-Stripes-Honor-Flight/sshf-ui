'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Airplane as AirplaneIcon } from '@phosphor-icons/react/dist/ssr/Airplane';

import { veteranHasNoGuardian } from '@/components/main/flight/roster-helpers';

export function countFlightSummaryMetrics(pairs) {
  let veterans = 0;
  let guardians = 0;
  let busMismatches = 0;
  let unpaired = 0;

  pairs.forEach((pair) => {
    if (pair.busMismatch) {
      busMismatches += 1;
    }
    if (veteranHasNoGuardian(pair)) {
      unpaired += 1;
    }
    pair.people.forEach((person) => {
      if (person.type === 'Veteran') {
        veterans += 1;
      } else if (person.type === 'Guardian') {
        guardians += 1;
      }
    });
  });

  return { veterans, guardians, busMismatches, unpaired };
}

function occupancyStyles(percentage) {
  return {
    barColor:
      percentage < 50
        ? 'var(--mui-palette-error-main)'
        : percentage < 85
          ? 'var(--mui-palette-warning-main)'
          : 'var(--mui-palette-success-main)',
    openColor:
      percentage < 50
        ? 'var(--mui-palette-error-main)'
        : 'var(--mui-palette-success-main)',
  };
}

function KpiTile({
  value,
  caption,
  groupLabel,
  tone = 'neutral',
  onActivate,
  activateLabel,
}) {
  const valueColor =
    tone === 'warning'
      ? 'warning.main'
      : tone === 'error'
        ? 'error.main'
        : 'text.primary';

  const content = (
    <Stack spacing={0.25} sx={{ minWidth: 0 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.2, color: valueColor }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {caption}
      </Typography>
    </Stack>
  );

  if (onActivate) {
    return (
      <Box
        component="button"
        type="button"
        onClick={onActivate}
        aria-label={activateLabel}
        sx={{
          textAlign: 'left',
          border: 0,
          p: 1.5,
          borderRadius: 1,
          bgcolor: 'background.paper',
          borderColor: 'divider',
          borderWidth: 1,
          borderStyle: 'solid',
          cursor: 'pointer',
          minWidth: 0,
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        {content}
      </Box>
    );
  }

  return (
    <Box
      role="group"
      aria-label={groupLabel ?? caption}
      sx={{
        p: 1.5,
        borderRadius: 1,
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        minWidth: 0,
      }}
    >
      {content}
    </Box>
  );
}

export function FlightDetailsSummary({ pairs, capacity, onSelectAssignmentsTab }) {
  const metrics = countFlightSummaryMetrics(pairs);
  const filled = metrics.veterans + metrics.guardians;
  const cap = capacity ?? 0;
  const open = Math.max(0, cap - filled);
  const percentage = cap > 0 ? Math.round((filled / cap) * 100) : 0;
  const { barColor, openColor } = occupancyStyles(percentage);

  return (
    <Box component="section" role="region" aria-label="Flight summary" sx={{ width: '100%' }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: { xs: 1, md: 1.5 },
        }}
      >
        <KpiTile groupLabel="Veterans" value={metrics.veterans} caption="veterans on flight" />
        <KpiTile groupLabel="Guardians" value={metrics.guardians} caption="guardians on flight" />
        <KpiTile
          groupLabel="Bus mismatches"
          value={metrics.busMismatches}
          caption="pairs on different buses"
          tone={metrics.busMismatches > 0 ? 'warning' : 'neutral'}
          onActivate={metrics.busMismatches > 0 && onSelectAssignmentsTab ? onSelectAssignmentsTab : undefined}
          activateLabel="Bus mismatches"
        />
        <KpiTile
          groupLabel="Unpaired"
          value={metrics.unpaired}
          caption="veterans need a guardian"
          tone={metrics.unpaired > 0 ? 'error' : 'neutral'}
        />
      </Box>

      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{ mt: { xs: 1.5, md: 2 } }}
      >
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
          <AirplaneIcon size={18} aria-hidden />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Seats
          </Typography>
        </Stack>
        <Box
          sx={{
            flex: 1,
            height: 6,
            borderRadius: 999,
            bgcolor: 'background.level1',
            overflow: 'hidden',
          }}
          role="progressbar"
          aria-valuenow={filled}
          aria-valuemin={0}
          aria-valuemax={cap}
          aria-label="Seat fill"
        >
          <Box
            sx={{
              height: '100%',
              width: `${Math.min(100, percentage)}%`,
              bgcolor: barColor,
              transition: 'width 0.3s ease',
            }}
          />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0, textAlign: 'right' }}>
          <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {filled} / {cap} filled
          </Box>
          {' · '}
          <Box component="span" sx={{ color: openColor, fontWeight: 600 }}>
            {open} open
          </Box>
        </Typography>
      </Stack>
    </Box>
  );
}