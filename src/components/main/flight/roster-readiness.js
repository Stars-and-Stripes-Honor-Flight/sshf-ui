import * as React from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getPairStatusIssues, veteranHasNoGuardian } from '@/components/main/flight/roster-helpers';

/**
 * @param {import('@/components/main/flight/roster-helpers').Pair} pair
 * @returns {{ primary: string, extraCount: number }}
 */
export function getRosterReadiness(pair) {
  const labels = [];
  const usedIds = new Set();

  if (veteranHasNoGuardian(pair)) {
    labels.push('Needs guardian');
    usedIds.add('noGuardian');
  }
  if (pair.busMismatch) {
    labels.push('Bus mismatch');
    usedIds.add('busMismatch');
  }

  const allIssues = getPairStatusIssues(pair);
  const mailIssue = allIssues.find((issue) => issue.id === 'veteranMissingMail');
  if (mailIssue) {
    labels.push(mailIssue.label);
    usedIds.add(mailIssue.id);
  }

  for (const issue of allIssues) {
    if (usedIds.has(issue.id)) {
      continue;
    }
    labels.push(issue.label);
    usedIds.add(issue.id);
  }

  if (labels.length === 0) {
    return { primary: 'Ready', extraCount: 0 };
  }

  return {
    primary: labels[0],
    extraCount: Math.max(0, labels.length - 1),
  };
}

/**
 * Single text readiness label (and optional +N) for compact roster rows.
 */
export function ReadinessLabel({ pair }) {
  const { primary, extraCount } = getRosterReadiness(pair);

  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Typography
        variant="body2"
        component="span"
        title={primary}
        sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
      >
        {primary}
      </Typography>
      {extraCount > 0 ? (
        <Typography variant="body2" component="span" sx={{ color: 'text.secondary', flexShrink: 0 }}>
          {`+${extraCount}`}
        </Typography>
      ) : null}
    </Stack>
  );
}
