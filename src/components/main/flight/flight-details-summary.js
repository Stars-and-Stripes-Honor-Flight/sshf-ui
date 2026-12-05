'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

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

function Metric({ label, value }) {
  return (
    <Stack
      component="div"
      role="group"
      aria-label={label}
      direction={{ xs: 'column', md: 'row' }}
      spacing={{ xs: 0.25, md: 1 }}
      sx={{ minWidth: 0, flex: '1 1 0', alignItems: { md: 'baseline' } }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
        {value}
      </Typography>
    </Stack>
  );
}

function BusMismatchesMetric({ value, onSelectAssignmentsTab }) {
  const label = 'Bus mismatches';

  if (value > 0 && onSelectAssignmentsTab) {
    return (
      <Button
        type="button"
        variant="text"
        onClick={onSelectAssignmentsTab}
        aria-label={label}
        sx={{
          minWidth: 0,
          flex: '1 1 0',
          display: { xs: 'block', md: 'flex' },
          alignItems: { md: 'baseline' },
          columnGap: { md: 1 },
          justifyContent: { md: 'flex-start' },
          textAlign: 'left',
          textTransform: 'none',
          p: 0,
          borderRadius: 1,
        }}
      >
        <Typography variant="caption" color="text.secondary" component="div">
          {label}
        </Typography>
        <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
          {value}
        </Typography>
      </Button>
    );
  }

  return <Metric label={label} value={value} />;
}

export function FlightDetailsSummary({ pairs, onSelectAssignmentsTab }) {
  const isNarrow = useMediaQuery('(max-width:599px)');
  const metrics = countFlightSummaryMetrics(pairs);
  const layout = isNarrow ? '2x2' : 'row';

  return (
    <Box
      component="section"
      role="region"
      aria-label="Flight summary"
      data-layout={layout}
      sx={{ width: '100%' }}
    >
      <Stack
        direction={layout === 'row' ? 'row' : 'row'}
        flexWrap="wrap"
        spacing={layout === 'row' ? 3 : 2}
        sx={{
          ...(layout === '2x2' && {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 2,
          }),
        }}
      >
        <Metric label="Veterans" value={metrics.veterans} />
        <Metric label="Guardians" value={metrics.guardians} />
        <BusMismatchesMetric
          value={metrics.busMismatches}
          onSelectAssignmentsTab={onSelectAssignmentsTab}
        />
        <Metric label="Unpaired" value={metrics.unpaired} />
      </Stack>
    </Box>
  );
}