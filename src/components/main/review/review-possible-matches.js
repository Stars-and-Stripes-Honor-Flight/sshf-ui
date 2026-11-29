'use client';

import * as React from 'react';
import Link from 'next/link';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { usePermissions } from '@/hooks/use-permissions';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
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

function shouldFetchPossibleMatches(appStatus) {
  if (appStatus === 'Accepted' || appStatus === 'Rejected' || appStatus === 'Trash') {
    return false;
  }
  if (appStatus === 'New' || appStatus === 'Hold' || appStatus == null) {
    return true;
  }
  return false;
}

export function ReviewPossibleMatches({ application }) {
  const { can } = usePermissions();
  const canReview = can(PERMISSIONS.APPLICATIONS_REVIEW);
  const [matches, setMatches] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);

  const applicationId = application?._id;
  const appStatus = application?.app_status;

  React.useEffect(() => {
    setDismissed(false);
  }, [applicationId]);

  React.useEffect(() => {
    if (!canReview || !applicationId || !shouldFetchPossibleMatches(appStatus)) {
      setMatches([]);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);

    const load = async () => {
      try {
        const data = await api.getReviewApplicationPossibleMatches(applicationId);
        if (!cancelled) {
          setMatches(Array.isArray(data?.matches) ? data.matches : []);
        }
      } catch {
        if (!cancelled) {
          setMatches([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [applicationId, appStatus, canReview]);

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