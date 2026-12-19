'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Airplane as AirplaneIcon } from '@phosphor-icons/react/dist/ssr/Airplane';

import { openCountColor, STACKED_SEGMENT_COLORS } from '@/components/main/flight/flight-details-summary';

const SEGMENT_KEYS = ['veterans', 'guardians', 'crew'];

const LEGEND_ITEMS = [
  { key: 'veterans', label: 'Vets' },
  { key: 'guardians', label: 'Grds' },
  { key: 'crew', label: 'Crew' },
];

export function hasFlightSeatCounts(flight) {
  if (!flight) {
    return false;
  }
  return SEGMENT_KEYS.every((key) => {
    const value = flight[key];
    return typeof value === 'number' && Number.isFinite(value);
  });
}

function segmentWidthPercent(count, scale) {
  if (!scale || scale <= 0) {
    return 0;
  }
  return (count / scale) * 100;
}

export function FlightSeatBar({ flightName, capacity, veterans, guardians, crew }) {
  const cap = capacity ?? 0;
  const filled = veterans + guardians + crew;
  const open = Math.max(0, cap - filled);
  const scale = Math.max(cap, filled);
  const ariaMax = scale;
  const ariaNow = Math.min(filled, ariaMax);
  const toneFilled = Math.min(filled, cap);

  const counts = { veterans, guardians, crew };

  return (
    <Stack spacing={0.75} sx={{ minWidth: 0, width: '100%' }}>
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        justifyContent="space-between"
        sx={{ minWidth: 0 }}
      >
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
          <AirplaneIcon size={18} aria-hidden />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Seats
          </Typography>
        </Stack>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ flexShrink: 0, textAlign: 'right', minWidth: 0 }}
        >
          <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {filled} / {cap} filled
          </Box>
          {' · '}
          <Box
            component="span"
            sx={(theme) => ({
              fontWeight: 600,
              color: openCountColor(toneFilled, cap, theme.palette.mode),
              ...theme.applyStyles('dark', {
                color: openCountColor(toneFilled, cap, 'dark'),
              }),
            })}
          >
            {open} open
          </Box>
        </Typography>
      </Stack>

      <Box
        sx={{
          width: '100%',
          height: 8,
          borderRadius: 1,
          bgcolor: 'background.level1',
          overflow: 'hidden',
        }}
        role="progressbar"
        aria-valuenow={ariaNow}
        aria-valuemin={0}
        aria-valuemax={ariaMax}
        aria-label={
          flightName
            ? `${flightName} seat fill by veterans, guardians, and crew`
            : 'Seat fill by veterans, guardians, and crew'
        }
      >
        <Box sx={{ display: 'flex', height: '100%', width: '100%' }}>
          {SEGMENT_KEYS.map((segment) => (
            <Box
              key={segment}
              data-segment={segment}
              sx={{
                height: '100%',
                width: `${segmentWidthPercent(counts[segment], scale)}%`,
                backgroundColor: STACKED_SEGMENT_COLORS[segment],
                flexShrink: 0,
                transition: 'width 0.3s ease',
              }}
            />
          ))}
        </Box>
      </Box>

      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
        {LEGEND_ITEMS.map(({ key, label }) => (
          <Stack key={key} direction="row" spacing={0.5} alignItems="center">
            <Box
              aria-hidden="true"
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: STACKED_SEGMENT_COLORS[key],
                flexShrink: 0,
              }}
            />
            <Typography variant="caption" color="text.secondary">
              {label} {counts[key]}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}