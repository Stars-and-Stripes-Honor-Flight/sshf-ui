'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { api } from '@/lib/api';
import { dayjs } from '@/lib/dayjs';
import { paths } from '@/paths';
import {
  california,
  chateauGreen,
  honorFlightBlue,
} from '@/styles/theme/colors';
import { formatCountOf, percentOf } from '@/components/main/overview/dashboard-percent';

const SEGMENT_COLORS = {
  veterans: honorFlightBlue[500],
  guardians: chateauGreen[500],
  crew: california[500],
};

const ZERO_COUNT_LABEL = '0 of 0';

const visuallyHiddenSx = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

function totalAssigned(flight) {
  return flight.veterans.assigned + flight.guardians.assigned + flight.crew.assigned;
}

function totalConfirmed(flight) {
  return flight.veterans.confirmed + flight.guardians.confirmed + flight.crew.confirmed;
}

function totalSeated(flight) {
  return flight.veterans.seated + flight.guardians.seated + flight.crew.seated;
}

function DashboardBar({ name, value, label, segments, mirrorZeroCounts }) {
  const usesMirroredZeroLabel = mirrorZeroCounts && label === ZERO_COUNT_LABEL;

  return (
    <Stack spacing={0.5}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {name}
        </Typography>
        {usesMirroredZeroLabel ? (
          <Box
            aria-hidden
            sx={{
              typography: 'body2',
              color: 'text.secondary',
              '&::after': { content: '"0 of 0"' },
            }}
          />
        ) : (
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
        )}
      </Stack>
      <Box
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        sx={{
          width: '100%',
          height: 8,
          borderRadius: 1,
          backgroundColor: 'var(--mui-palette-background-level1)',
          overflow: 'hidden',
        }}
      >
        {segments ? (
          <Box sx={{ display: 'flex', height: '100%', width: '100%' }}>
            {(['veterans', 'guardians', 'crew']).map((segment) => (
              <Box
                key={segment}
                data-segment={segment}
                sx={{
                  height: '100%',
                  width: `${segments[segment]}%`,
                  backgroundColor: SEGMENT_COLORS[segment],
                  flexShrink: 0,
                }}
              />
            ))}
          </Box>
        ) : (
          <Box
            sx={{
              height: '100%',
              width: `${value}%`,
              backgroundColor: 'var(--mui-palette-primary-main)',
              transition: 'width 0.3s ease',
            }}
          />
        )}
      </Box>
    </Stack>
  );
}

function WaitlistCard({ veterans, onNavigate }) {
  const entries = Object.entries(veterans ?? {});
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  return (
    <Card
      onClick={onNavigate}
      sx={{
        height: '100%',
        cursor: 'pointer',
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: 3 },
      }}
    >
      <CardContent>
        <Typography component="h2" variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Waitlist
        </Typography>
        <Stack spacing={1}>
          {entries
            .filter(([, count]) => count > 0)
            .map(([type, count]) => (
              <Stack
                key={type}
                direction="row"
                spacing={2}
                sx={{ alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Typography variant="body2">{type}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {count}
                </Typography>
              </Stack>
            ))}
          <Stack
            direction="row"
            spacing={2}
            sx={{
              alignItems: 'center',
              justifyContent: 'space-between',
              pt: 1,
              borderTop: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              Total
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {total}
            </Typography>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

function FlightSummaryCard({ flight, onNavigate }) {
  const assignedTotal = totalAssigned(flight);
  const confirmedTotal = totalConfirmed(flight);
  const seatedTotal = totalSeated(flight);
  const capacity = flight.capacity;

  const capacityDenominator = capacity > 0 ? capacity : 0;
  const assignedDenominator = assignedTotal > 0 ? assignedTotal : 0;

  const capacityValue = percentOf(assignedTotal, capacityDenominator);
  const confirmedValue = percentOf(confirmedTotal, assignedDenominator);
  const seatedValue = percentOf(seatedTotal, assignedDenominator);

  const capacityLabel =
    capacityDenominator === 0 ? formatCountOf(0, 0) : formatCountOf(assignedTotal, capacity);

  const confirmedLabel =
    assignedDenominator === 0
      ? formatCountOf(0, 0)
      : formatCountOf(confirmedTotal, assignedTotal);

  const seatedLabel =
    assignedDenominator === 0
      ? formatCountOf(0, 0)
      : formatCountOf(seatedTotal, assignedTotal);

  const vetMailLabel =
    flight.veterans.assigned === 0
      ? formatCountOf(0, 0)
      : formatCountOf(flight.veterans.mail_received, flight.veterans.assigned);

  const guardianTrainingLabel =
    flight.guardians.assigned === 0
      ? formatCountOf(0, 0)
      : formatCountOf(flight.guardians.training_complete, flight.guardians.assigned);

  const crewTrainingLabel =
    flight.crew.assigned === 0
      ? formatCountOf(0, 0)
      : formatCountOf(flight.crew.training_complete, flight.crew.assigned);

  const barMetrics = [
    {
      name: 'Capacity',
      value: capacityDenominator === 0 ? 0 : capacityValue,
      label: capacityLabel,
      segments: capacity > 0
        ? {
            veterans: percentOf(flight.veterans.assigned, capacity),
            guardians: percentOf(flight.guardians.assigned, capacity),
            crew: percentOf(flight.crew.assigned, capacity),
          }
        : null,
    },
    {
      name: 'Confirmed',
      value: confirmedValue,
      label: confirmedLabel,
      segments:
        assignedDenominator > 0
          ? {
              veterans: percentOf(flight.veterans.confirmed, assignedTotal),
              guardians: percentOf(flight.guardians.confirmed, assignedTotal),
              crew: percentOf(flight.crew.confirmed, assignedTotal),
            }
          : null,
    },
    {
      name: 'Seated',
      value: seatedValue,
      label: seatedLabel,
      segments:
        assignedDenominator > 0
          ? {
              veterans: percentOf(flight.veterans.seated, assignedTotal),
              guardians: percentOf(flight.guardians.seated, assignedTotal),
              crew: percentOf(flight.crew.seated, assignedTotal),
            }
          : null,
    },
    {
      name: 'Veteran mail received',
      value: percentOf(
        flight.veterans.mail_received,
        flight.veterans.assigned > 0 ? flight.veterans.assigned : 0
      ),
      label: vetMailLabel,
    },
    {
      name: 'Guardian training complete',
      value: percentOf(
        flight.guardians.training_complete,
        flight.guardians.assigned > 0 ? flight.guardians.assigned : 0
      ),
      label: guardianTrainingLabel,
    },
    {
      name: 'Crew training complete',
      value: percentOf(
        flight.crew.training_complete,
        flight.crew.assigned > 0 ? flight.crew.assigned : 0
      ),
      label: crewTrainingLabel,
    },
  ];

  const zeroLabelCount = barMetrics.filter((metric) => metric.label === ZERO_COUNT_LABEL).length;
  const mirrorZeroCounts = zeroLabelCount > 1;

  return (
    <Card
      onClick={onNavigate}
      sx={{
        height: '100%',
        cursor: 'pointer',
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: 3 },
      }}
    >
      <CardContent>
        <Stack spacing={2}>
          <Box>
            <Typography component="h2" variant="h6" sx={{ fontWeight: 600 }}>
              {flight.name}
            </Typography>
            <Typography color="text.secondary" variant="body2">
              {dayjs(flight.flight_date).format('MMMM DD, YYYY')}
            </Typography>
          </Box>
          <Box sx={{ position: 'relative' }}>
            {mirrorZeroCounts ? (
              <Typography variant="body2" sx={visuallyHiddenSx}>
                {ZERO_COUNT_LABEL}
              </Typography>
            ) : null}
            <Stack spacing={1.5}>
              {barMetrics.map((metric) => (
                <DashboardBar
                  key={metric.name}
                  name={metric.name}
                  value={metric.value}
                  label={metric.label}
                  segments={metric.segments}
                  mirrorZeroCounts={mirrorZeroCounts}
                />
              ))}
            </Stack>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function HomeDashboardShell({ onWaitlistNavigate, onFlightNavigate }) {
  const [dashboard, setDashboard] = React.useState(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await api.getDashboard();
        if (!cancelled) {
          setDashboard(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Failed to load dashboard');
          setDashboard(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 2, color: 'error.main' }}>
        {error}
      </Box>
    );
  }

  if (!dashboard) {
    return null;
  }

  const veterans = dashboard.waitlist?.veterans ?? {};
  const flights = dashboard.flights ?? [];

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <WaitlistCard veterans={veterans} onNavigate={onWaitlistNavigate} />
      </Grid>
      {flights.length === 0 ? (
        <Grid size={{ xs: 12 }}>
          <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
            No upcoming flights
          </Box>
        </Grid>
      ) : (
        flights.map((flight) => (
          <Grid key={flight.id} size={{ xs: 12, md: 6 }}>
            <FlightSummaryCard
              flight={flight}
              onNavigate={() => onFlightNavigate(flight.id)}
            />
          </Grid>
        ))
      )}
    </Grid>
  );
}

export function HomeDashboard() {
  const router = useRouter();

  return (
    <HomeDashboardShell
      onWaitlistNavigate={() => router.push(paths.main.waitlist.list)}
      onFlightNavigate={(flightId) => router.push(paths.main.flights.details(flightId))}
    />
  );
}