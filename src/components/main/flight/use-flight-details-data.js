import * as React from 'react';

import { api } from '@/lib/api';

/**
 * Load a flight roster, assignments, and flight document. Drops a response
 * that arrives after the flight id changes.
 * @param {string | null} flightId
 */
export function useFlightDetailsData(flightId) {
  const [flightData, setFlightData] = React.useState(null);
  const [flightDocument, setFlightDocument] = React.useState(null);
  const [assignmentData, setAssignmentData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [retryKey, setRetryKey] = React.useState(0);

  React.useEffect(() => {
    let ignore = false;

    const fetchFlightData = async () => {
      try {
        setLoading(true);
        const [detailsData, nextAssignmentData, flightRecord] = await Promise.all([
          api.getFlightDetails(flightId),
          api.getFlightAssignments(flightId),
          api.getFlight(flightId),
        ]);
        if (ignore) {
          return;
        }
        setError(null);
        setFlightData(detailsData);
        setAssignmentData(nextAssignmentData);
        setFlightDocument(flightRecord);
      } catch (err) {
        if (ignore) {
          return;
        }
        if (err?.status === 403) {
          console.error('Failed to fetch flight data', 403);
        } else {
          console.error('Failed to fetch flight data:', err);
        }
        setError({
          status: err.status,
          message:
            err.status === 404
              ? 'This flight is not in the system.'
              : 'Something went wrong while loading this flight.',
        });
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    if (flightId) {
      fetchFlightData();
    }

    return () => {
      ignore = true;
    };
  }, [flightId, retryKey]);

  const refreshRoster = React.useCallback(async () => {
    const [detailsData, nextAssignmentData] = await Promise.all([
      api.getFlightDetails(flightId),
      api.getFlightAssignments(flightId),
    ]);
    setFlightData(detailsData);
    setAssignmentData(nextAssignmentData);
  }, [flightId]);

  const refetchFlightData = React.useCallback(async () => {
    const [detailsData, nextAssignmentData, flightRecord] = await Promise.all([
      api.getFlightDetails(flightId),
      api.getFlightAssignments(flightId),
      api.getFlight(flightId),
    ]);
    setFlightData(detailsData);
    setAssignmentData(nextAssignmentData);
    setFlightDocument(flightRecord);
  }, [flightId]);

  const retry = React.useCallback(() => {
    setRetryKey((key) => key + 1);
  }, []);

  return {
    flightData,
    setFlightData,
    flightDocument,
    setFlightDocument,
    assignmentData,
    setAssignmentData,
    loading,
    error,
    retry,
    refreshRoster,
    refetchFlightData,
  };
}
