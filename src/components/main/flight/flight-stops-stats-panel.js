'use client';

import * as React from 'react';
import Stack from '@mui/material/Stack';

import { FlightStopsCard } from '@/components/main/flight/flight-stops-card';
import { FlightStatsSection } from '@/components/main/flight/flight-stats-section';

export function FlightStopsStatsPanel({
  canManageFlights,
  flightDocument,
  isCompleted,
  onStopsSaved,
  onStopsDirtyChange,
  stats,
  flightId,
}) {
  return (
    <Stack spacing={3}>
      {canManageFlights && flightDocument ? (
        <FlightStopsCard
          flight={flightDocument}
          disabled={isCompleted}
          onSaved={onStopsSaved}
          onDirtyChange={onStopsDirtyChange}
        />
      ) : null}
      <FlightStatsSection stats={stats} flightId={flightId} />
    </Stack>
  );
}