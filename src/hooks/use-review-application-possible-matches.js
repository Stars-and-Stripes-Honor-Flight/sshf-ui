import * as React from 'react';

import { usePermissions } from '@/hooks/use-permissions';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';

export function shouldFetchReviewPossibleMatches(appStatus) {
  if (appStatus === 'Accepted' || appStatus === 'Rejected' || appStatus === 'Trash') {
    return false;
  }
  if (appStatus === 'New' || appStatus === 'Hold' || appStatus == null) {
    return true;
  }
  return false;
}

/**
 * Load possible duplicate matches for a review application (issue #301 / #345).
 */
export function useReviewApplicationPossibleMatches(application, { enabled = true } = {}) {
  const { can } = usePermissions();
  const canReview = can(PERMISSIONS.APPLICATIONS_REVIEW);
  const applicationId = application?._id;
  const appStatus = application?.app_status;

  const [matches, setMatches] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [loadFailed, setLoadFailed] = React.useState(false);

  React.useEffect(() => {
    if (!enabled || !canReview || !applicationId || !shouldFetchReviewPossibleMatches(appStatus)) {
      setMatches([]);
      setLoading(false);
      setLoadFailed(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);

    const load = async () => {
      try {
        const data = await api.getReviewApplicationPossibleMatches(applicationId);
        if (!cancelled) {
          setMatches(Array.isArray(data?.matches) ? data.matches : []);
        }
      } catch {
        if (!cancelled) {
          setMatches([]);
          setLoadFailed(true);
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
  }, [applicationId, appStatus, canReview, enabled]);

  return { matches, loading, loadFailed };
}