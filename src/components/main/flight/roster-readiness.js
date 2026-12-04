import * as React from 'react';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';

import { getPairStatusIssues, veteranHasNoGuardian } from '@/components/main/flight/roster-helpers';

/**
 * @param {import('@/components/main/flight/roster-helpers').Pair} pair
 * @returns {{ primary: string, extraCount: number }}
 */
export function getRosterReadiness(pair) {
  const tagged = [];

  if (veteranHasNoGuardian(pair)) {
    tagged.push('Needs guardian');
  }
  if (pair.busMismatch) {
    tagged.push('Bus mismatch');
  }

  const mailIssue = getPairStatusIssues(pair).find((issue) => issue.id === 'veteranMissingMail');
  if (mailIssue) {
    tagged.push(mailIssue.label);
  }

  if (tagged.length === 0) {
    return { primary: 'Ready', extraCount: 0 };
  }

  return {
    primary: tagged[0],
    extraCount: Math.max(0, tagged.length - 1),
  };
}

/**
 * Single text readiness label (and optional +N) for compact roster rows.
 */
export function ReadinessLabel({ pair }) {
  const { primary, extraCount } = getRosterReadiness(pair);

  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
      <Typography variant="body2" component="span">
        {primary}
      </Typography>
      {extraCount > 0 ? (
        <Typography variant="body2" component="span" sx={{ color: 'text.secondary' }}>
          {`+${extraCount}`}
        </Typography>
      ) : null}
    </Stack>
  );
}