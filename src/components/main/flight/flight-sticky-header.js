'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { StickyHeaderShell } from '@/components/main/shared/sticky-header-shell';
import { FlightStatusChip } from '@/components/main/flight/flight-status-chip';
import { formatFlightNameForDisplay } from '@/lib/flights';
import { dayjs } from '@/lib/dayjs';

function formatFlightStickyDate(flightDate) {
  if (flightDate == null || flightDate === '') {
    return null;
  }
  const parsed = dayjs(flightDate);
  if (!parsed.isValid()) {
    return null;
  }
  return parsed.format('ddd, MMM D, YYYY');
}

function formatCapacityLine(filled, capacity) {
  if (capacity == null || capacity <= 0) {
    return filled > 0 ? `${filled} booked` : null;
  }
  return `${filled} / ${capacity} filled`;
}

export function FlightStickyHeader({ flightName, flightDate, isCompleted, filled, capacity }) {
  const displayName = formatFlightNameForDisplay(flightName);
  if (!displayName) {
    return null;
  }

  const dateLabel = formatFlightStickyDate(flightDate);
  const capacityLabel = formatCapacityLine(filled ?? 0, capacity);
  const metaLine = [dateLabel, capacityLabel].filter(Boolean).join(' · ');

  return (
    <StickyHeaderShell>
      <Stack
        direction="row"
        spacing={2}
        alignItems="center"
        justifyContent="space-between"
        sx={{
          maxWidth: 'var(--Content-maxWidth)',
          margin: '0 auto',
          width: '100%',
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center" flex={1} sx={{ minWidth: 0 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 'bold',
              color: 'primary.main',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              flex: 1,
              minWidth: 0,
            }}
          >
            {displayName}
          </Typography>
          <FlightStatusChip isCompleted={Boolean(isCompleted)} />
          {metaLine ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                display: { xs: 'none', sm: 'block' },
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                flexShrink: 1,
                minWidth: 0,
              }}
            >
              {metaLine}
            </Typography>
          ) : null}
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            flexShrink: 0,
            display: { xs: 'none', md: 'block' },
          }}
        >
          Viewing Flight
        </Typography>
      </Stack>
    </StickyHeaderShell>
  );
}