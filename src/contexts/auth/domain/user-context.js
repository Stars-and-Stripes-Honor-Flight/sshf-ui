'use client';

import * as React from 'react';

import { api } from '@/lib/api';
import { authClient } from '@/lib/auth/domain/client';
import { PERMISSIONS, hasPermission } from '@/lib/auth/permissions';
import { onPermissionsStale } from '@/lib/auth/permissions-refresh';
import { logger } from '@/lib/default-logger';
import {
  FLIGHTS_LIST_STORAGE_KEY,
  clearSessionData,
  createSessionDataGuard,
} from '@/lib/session-data';

export const UserContext = React.createContext(undefined);

export function UserProvider({ children }) {
  const [state, setState] = React.useState({
    user: null,
    error: null,
    isLoading: true,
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
        clearSessionData();
        setState((prev) => ({
          ...prev,
          user: null,
          error: null,
          isLoading: false,
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        user: data,
        error: null,
        isLoading: false,
      }));

      // Load flights into local storage only after authentication is confirmed and user data exists
      const isSessionCurrent = createSessionDataGuard();
      try {
        const existingFlights = localStorage.getItem(FLIGHTS_LIST_STORAGE_KEY);
        if (!existingFlights && data.id && hasPermission(data.permissions, PERMISSIONS.RECORDS_READ)) {
          const flights = await api.listFlights();
          if (isSessionCurrent()) {
            localStorage.setItem(FLIGHTS_LIST_STORAGE_KEY, JSON.stringify(flights));
          }
        }
      } catch (err) {
        logger.error('Failed to load flights:', err);
        localStorage.removeItem(FLIGHTS_LIST_STORAGE_KEY);
      }
    } catch (err) {
      logger.error(err);
      clearSessionData();
      setState((prev) => ({
        ...prev,
        user: null,
        error: null,
        isLoading: false,
      }));
    }
  }, []);

  const refreshPermissions = React.useCallback(async () => {
    try {
      const { data, error } = await authClient.getUser();
      if (error || !data) {
        clearSessionData();
        setState((prev) => ({
          ...prev,
          user: null,
          error: null,
          isLoading: false,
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

  // Check session on mount
  React.useEffect(() => {
    checkSession();
  }, [checkSession]);

  return <UserContext.Provider value={{ ...state, checkSession }}>{children}</UserContext.Provider>;
}

export const UserConsumer = UserContext.Consumer;
