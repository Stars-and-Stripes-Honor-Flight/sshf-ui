'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { Airplane as AirplaneIcon } from '@phosphor-icons/react/dist/ssr/Airplane';

import { isCrewGuardian, veteranHasNoGuardian } from '@/components/main/flight/roster-helpers';
import {
  california,
  chateauGreen,
  honorFlightBlue,
  redOrange,
  stormGrey,
} from '@/styles/theme/colors';

export const STACKED_SEGMENT_COLORS = {
  veterans: honorFlightBlue[500],
  guardians: redOrange[500],
  crew: california[500],
};

export function countFlightSummaryMetrics(pairs) {
  let veterans = 0;
  let guardians = 0;
  let crew = 0;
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
        if (isCrewGuardian(person)) {
          crew += 1;
        } else {
          guardians += 1;
        }
      }
    });
  });

  return { veterans, guardians, crew, busMismatches, unpaired };
}

function segmentPercent(count, capacity) {
  if (!capacity || capacity <= 0) {
    return 0;
  }
  return Math.min(100, (count / capacity) * 100);
}

/**
 * Exported for unit tests — open seats tone matches capacity pressure.
 * chateauGreen[500] is 2.74:1 on white and [600] is 4.05:1. [700] is the
 * lightest step that clears 4.5:1. Dark surfaces keep [500] (~6.7:1).
 */
export function openCountColor(filled, capacity, mode = 'light') {
  if (!capacity || capacity <= 0) {
    return 'inherit';
  }
  if (filled > capacity) {
    return 'var(--mui-palette-error-main)';
  }
  return mode === 'dark' ? chateauGreen[500] : chateauGreen[700];
}

/**
 * Caption/title color on summary tiles. text.secondary (#667085) is 4.36:1
 * on the error wash (#feeceb). stormGrey[600] is 5.68:1 there and 6.00:1
 * on the warning wash. Dark mode keeps text.secondary.
 */
export function summaryMutedTextColor(tone, isDark) {
  if (!isDark && (tone === 'error' || tone === 'warning')) {
    return stormGrey[600];
  }
  return 'text.secondary';
}

function KpiTile({
  title,
  value,
  caption,
  groupLabel,
  tone = 'neutral',
  accentColor,
  onActivate,
  activateLabel,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const mutedColor = summaryMutedTextColor(tone, isDark);
  const valueColor =
    tone === 'warning'
      ? 'warning.main'
      : tone === 'error'
        ? 'error.main'
        : 'text.primary';

  const toneFill =
    tone === 'warning'
      ? alpha(theme.palette.warning.main, isDark ? 0.18 : 0.1)
      : tone === 'error'
        ? alpha(theme.palette.error.main, isDark ? 0.18 : 0.1)
        : theme.palette.background.paper;

  const tileSx = {
    p: 1.5,
    borderRadius: 1,
    bgcolor: toneFill,
    border: 1,
    borderColor: 'divider',
    minWidth: 0,
    textAlign: 'left',
    ...(onActivate
      ? {
          cursor: 'pointer',
          border: 0,
          width: '100%',
          font: 'inherit',
          '&:hover': { bgcolor: tone === 'neutral' ? 'action.hover' : undefined },
        }
      : {}),
  };

  const inner = (
    <Stack spacing={0.5} sx={{ minWidth: 0 }}>
      <Stack direction="row" spacing={0.75} alignItems="center">
        {accentColor ? (
          <Box
            aria-hidden
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: accentColor,
              flexShrink: 0,
              boxShadow: `0 0 0 1px ${accentColor}33`,
            }}
          />
        ) : null}
        <Typography variant="caption" sx={{ fontWeight: 600, color: mutedColor }}>
          {title}
        </Typography>
      </Stack>
      <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.2, color: valueColor }}>
        {value}
      </Typography>
      <Typography variant="caption" sx={{ color: mutedColor }}>
        {caption}
      </Typography>
    </Stack>
  );

  if (onActivate) {
    return (
      <Box component="button" type="button" onClick={onActivate} aria-label={activateLabel} sx={tileSx}>
        {inner}
      </Box>
    );
  }

  return (
    <Box role="group" aria-label={groupLabel ?? title} sx={tileSx}>
      {inner}
    </Box>
  );
}

export function FlightDetailsSummary({ pairs, capacity, onSelectAssignmentsTab }) {
  const theme = useTheme();
  const metrics = countFlightSummaryMetrics(pairs);
  const cap = capacity ?? 0;
  const filled = metrics.veterans + metrics.guardians + metrics.crew;
  const open = Math.max(0, cap - filled);

  const segments = {
    veterans: segmentPercent(metrics.veterans, cap),
    guardians: segmentPercent(metrics.guardians, cap),
    crew: segmentPercent(metrics.crew, cap),
  };

  return (
    <Box component="section" role="region" aria-label="Flight summary" sx={{ width: '100%', minWidth: 0 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(5, minmax(0, 1fr))',
          },
          gap: { xs: 1, md: 1.5 },
        }}
      >
        <KpiTile
          title="Veterans"
          groupLabel="Veterans"
          value={metrics.veterans}
          caption="veterans on flight"
          accentColor={STACKED_SEGMENT_COLORS.veterans}
        />
        <KpiTile
          title="Guardians"
          groupLabel="Guardians"
          value={metrics.guardians}
          caption="guardians on flight"
          accentColor={STACKED_SEGMENT_COLORS.guardians}
        />
        <KpiTile
          title="Crew"
          groupLabel="Crew"
          value={metrics.crew}
          caption="crew on flight"
          accentColor={STACKED_SEGMENT_COLORS.crew}
        />
        <KpiTile
          title="Bus Mismatches"
          groupLabel="Bus mismatches"
          value={metrics.busMismatches}
          caption="pairs on different buses"
          tone={metrics.busMismatches > 0 ? 'warning' : 'neutral'}
          onActivate={metrics.busMismatches > 0 && onSelectAssignmentsTab ? onSelectAssignmentsTab : undefined}
          activateLabel="Bus mismatches"
        />
        <KpiTile
          title="Unpaired"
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
        sx={{ mt: { xs: 1.5, md: 2 }, minWidth: 0 }}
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
            minWidth: 0,
            height: 8,
            borderRadius: 1,
            bgcolor: 'background.level1',
            overflow: 'hidden',
          }}
          role="progressbar"
          aria-valuenow={filled}
          aria-valuemin={0}
          aria-valuemax={cap}
          aria-label="Seat fill"
        >
          <Box sx={{ display: 'flex', height: '100%', width: '100%' }}>
            {(['veterans', 'guardians', 'crew']).map((segment) => (
              <Box
                key={segment}
                data-segment={segment}
                sx={{
                  height: '100%',
                  width: `${segments[segment]}%`,
                  backgroundColor: STACKED_SEGMENT_COLORS[segment],
                  flexShrink: 0,
                  transition: 'width 0.3s ease',
                }}
              />
            ))}
          </Box>
        </Box>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ flexShrink: 0, textAlign: 'right', maxWidth: { xs: '42%', md: 'none' } }}
        >
          <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {filled} / {cap} filled
          </Box>
          {' · '}
          <Box component="span" sx={{ color: openCountColor(filled, cap, theme.palette.mode), fontWeight: 600 }}>
            {open} open
          </Box>
        </Typography>
      </Stack>
    </Box>
  );
}