'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { api } from '@/lib/api';
import { rosterOutlinedSemanticChipSx } from '@/components/main/flight/roster-accessible-chips';
import { dayjs } from '@/lib/dayjs';
import { paths } from '@/paths';
import {
  california,
  chateauGreen,
  honorFlightBlue,
  redOrange,
} from '@/styles/theme/colors';
import { formatCountOf, percentOf } from '@/components/main/overview/dashboard-percent';

const STACKED_SEGMENT_COLORS = {
  veterans: honorFlightBlue[500],
  guardians: redOrange[500],
  crew: california[500],
};

const SINGLE_BAR_COLOR = chateauGreen[500];

function totalAssigned(flight) {
  return flight.veterans.assigned + flight.guardians.assigned + flight.crew.assigned;
}

function totalConfirmed(flight) {
  return flight.veterans.confirmed + flight.guardians.confirmed + flight.crew.confirmed;
}

function totalSeated(flight) {
  return flight.veterans.seated + flight.guardians.seated + flight.crew.seated;
}

function totalMedicalForm(flight) {
  return flight.veterans.medical_form + flight.guardians.medical_form + flight.crew.medical_form;
}

function hasFiniteMedicalFormCounts(flight) {
  return [flight.veterans, flight.guardians, flight.crew].every(
    (bucket) => typeof bucket.medical_form === 'number' && Number.isFinite(bucket.medical_form)
  );
}

function DashboardBar({ name, value, label, segments, missing }) {
  const theme = useTheme();
  const showMissing = typeof missing === 'number' && missing > 0;

  return (
    <Stack spacing={0.5}>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5 }}
      >
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {name}
        </Typography>
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
          {showMissing ? (
            <Chip
              label={`${missing} missing`}
              size="small"
              variant="outlined"
              sx={{
                ...rosterOutlinedSemanticChipSx(theme, 'warning'),
                fontSize: '0.75rem',
                height: 'auto',
                py: 0.25,
              }}
            />
          ) : null}
        </Stack>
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
                  backgroundColor: STACKED_SEGMENT_COLORS[segment],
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
              backgroundColor: SINGLE_BAR_COLOR,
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

  if (hasFiniteMedicalFormCounts(flight)) {
    const medicalReceived = totalMedicalForm(flight);
    const medicalLabel =
      assignedTotal === 0
        ? formatCountOf(0, 0)
        : formatCountOf(medicalReceived, assignedTotal);
    const medicalMissing = Math.max(0, assignedTotal - medicalReceived);

    barMetrics.push({
      name: 'Medical forms',
      value: percentOf(medicalReceived, assignedDenominator),
      label: medicalLabel,
      segments:
        assignedDenominator > 0
          ? {
              veterans: percentOf(flight.veterans.medical_form, assignedTotal),
              guardians: percentOf(flight.guardians.medical_form, assignedTotal),
              crew: percentOf(flight.crew.medical_form, assignedTotal),
            }
          : null,
      missing: medicalMissing,
    });
  }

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
          <Stack spacing={1.5}>
            {barMetrics.map((metric) => (
              <DashboardBar
                key={metric.name}
                name={metric.name}
                value={metric.value}
                label={metric.label}
                segments={metric.segments}
                missing={metric.missing}
              />
            ))}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function HomeDashboard() {
  const router = useRouter();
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
        <WaitlistCard
          veterans={veterans}
          onNavigate={() => router.push(paths.main.waitlist.list)}
        />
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
              onNavigate={() => router.push(paths.main.flights.details(flight.id))}
            />
          </Grid>
        ))
      )}
    </Grid>
  );
}