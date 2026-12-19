'use client';

import * as React from 'react';

import { api } from '@/lib/api';
import { reportApiError } from '@/lib/api-error';
import { authClient } from '@/lib/auth/domain/client';
import { hasPermission, PERMISSIONS } from '@/lib/auth/permissions';
import { onPermissionsStale } from '@/lib/auth/permissions-refresh';
import { logger } from '@/lib/default-logger';
import { FLIGHTS_UPDATED_EVENT, getFlights } from '@/lib/flights';

export const UserContext = React.createContext(undefined);

function clearCachedSession() {
  localStorage.removeItem('user-data');
  localStorage.removeItem('flights-list');
}

export function UserProvider({ children }) {
  const [state, setState] = React.useState({
    user: null,
    error: null,
    isLoading: true,
    flights: [],
    flightsLoading: true,
  });

  const checkSession = React.useCallback(async () => {
    // Stay loading until the server lookup settles. Cached user-data is not a session.
    setState((prev) => ({
      ...prev,
      error: null,
      isLoading: true,
    }));

    try {
      const { data, error } = await authClient.getUser();

      if (error || !data) {
        if (error) {
          logger.error(error);
        }
        clearCachedSession();
        setState((prev) => ({
          ...prev,
          user: null,
          error: null,
          isLoading: false,
          flights: [],
          flightsLoading: false,
        }));
        return;
      }

      const existingFlights = localStorage.getItem('flights-list');
      const canReadRecords = Boolean(data.id) && hasPermission(data.permissions, PERMISSIONS.RECORDS_READ);
      const shouldFetchFlights = !existingFlights && canReadRecords;

      setState((prev) => ({
        ...prev,
        user: data,
        error: null,
        isLoading: false,
        flights: getFlights(),
        flightsLoading: shouldFetchFlights,
      }));

      // Load flights into local storage only after authentication is confirmed and user data exists
      try {
        if (shouldFetchFlights) {
          const flights = await api.listFlights();
          const nextFlights = Array.isArray(flights) ? flights : [];
          localStorage.setItem('flights-list', JSON.stringify(nextFlights));
          setState((prev) => ({
            ...prev,
            flights: nextFlights,
            flightsLoading: false,
          }));
        }
      } catch (err) {
        logger.error('Failed to load flights:', err);
        reportApiError(err, "Couldn't load the flight list.");
        localStorage.removeItem('flights-list');
        setState((prev) => ({
          ...prev,
          flights: [],
          flightsLoading: false,
        }));
      }
    } catch (err) {
      logger.error(err);
      clearCachedSession();
      setState((prev) => ({
        ...prev,
        user: null,
        error: null,
        isLoading: false,
        flights: [],
        flightsLoading: false,
      }));
    }
  }, []);

  const refreshPermissions = React.useCallback(async () => {
    try {
      const { data, error } = await authClient.getUser();
      if (error || !data) {
        clearCachedSession();
        setState((prev) => ({
          ...prev,
          user: null,
          error: null,
          isLoading: false,
          flights: [],
          flightsLoading: false,
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        user: data,
        error: null,
      }));
    } catch (err) {
      logger.error(err);
    }
  }, []);

  React.useEffect(() => {
    return onPermissionsStale(() => {
      refreshPermissions();
    });
  }, [refreshPermissions]);

  React.useEffect(() => {
    const expiresAt = state.user?.expiresAt;
    if (!expiresAt) {
      return undefined;
    }

    const ms = new Date(expiresAt).getTime() - Date.now();
    const delay = Number.isFinite(ms) ? Math.max(ms, 5000) : 5000;
    const id = setTimeout(() => {
      refreshPermissions();
    }, delay);
    return () => clearTimeout(id);
  }, [state.user?.expiresAt, refreshPermissions]);

  React.useEffect(() => {
    const onFlightsUpdated = (event) => {
      const nextFlights = Array.isArray(event.detail) ? event.detail : getFlights();
      setState((prev) => ({
        ...prev,
        flights: nextFlights,
        flightsLoading: false,
      }));
    };

    window.addEventListener(FLIGHTS_UPDATED_EVENT, onFlightsUpdated);
    return () => window.removeEventListener(FLIGHTS_UPDATED_EVENT, onFlightsUpdated);
  }, []);

  // Check session on mount
  React.useEffect(() => {
    checkSession();
  }, [checkSession]);

  const value = React.useMemo(() => ({ ...state, checkSession }), [checkSession, state]);

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
