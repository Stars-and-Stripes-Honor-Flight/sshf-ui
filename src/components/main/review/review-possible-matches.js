'use client';

import * as React from 'react';
import Link from 'next/link';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { useReviewApplicationPossibleMatches } from '@/hooks/use-review-application-possible-matches';
import { paths } from '@/paths';

function formatMatchType(type) {
  if (type === 'VeteranApp' || type === 'Veteran') {
    return 'Veteran';
  }
  if (type === 'GuardianApp' || type === 'Guardian') {
    return 'Guardian';
  }
  return type || '—';
}

function formatMatchSource(source) {
  return source === 'review' ? 'Review queue' : 'Logistics';
}

function matchHref(match) {
  if (match.source === 'review') {
    return paths.main.review.applications.detail(match.id);
  }
  if (match.type === 'Guardian') {
    return paths.main.guardians.details(match.id);
  }
  return paths.main.veterans.details(match.id);
}

export function ReviewPossibleMatches({ application, fetchState }) {
  const internal = useReviewApplicationPossibleMatches(application, { enabled: !fetchState });
  const { matches, loading, loadFailed } = fetchState ?? internal;
  const [dismissed, setDismissed] = React.useState(false);

  const applicationId = application?._id;

  React.useEffect(() => {
    setDismissed(false);
  }, [applicationId]);

  if (loading || dismissed || matches.length === 0) {
    return null;
  }

  const titleId = `review-possible-duplicates-${applicationId}`;

  return (
    <Alert severity="warning" onClose={() => setDismissed(true)} aria-labelledby={titleId}>
      <AlertTitle id={titleId}>Possible duplicates found</AlertTitle>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {matches.map((match) => (
          <Box component="li" role="listitem" key={`${match.source}-${match.id}`} sx={{ mb: 0.5 }}>
            <Link href={matchHref(match)}>{match.name}</Link>
            {' · '}
            <Box component="span">{formatMatchType(match.type)}</Box>
            {' · '}
            <Box component="span">{formatMatchSource(match.source)}</Box>
            {' · '}
            <Box component="span">
              Score: {match.score}
            </Box>
            {match.reasons?.length ? (
              <>
                {' · '}
                <Box component="span">{match.reasons.join(', ')}</Box>
              </>
            ) : null}
            {match.crossType ? (
              <>
                {' · '}
                <Typography component="span" variant="body2">
                  Other type
                </Typography>
              </>
            ) : null}
          </Box>
        ))}
      </Box>
    </Alert>
  );
}

export function ReviewPossibleMatchesLoadFailedAlert({ visible }) {
  if (!visible) {
    return null;
  }

  return (
    <Alert severity="warning" role="alert">
      Could not load possible duplicate matches. You can still review this application, but duplicate checks
      may be incomplete.
    </Alert>
  );
}