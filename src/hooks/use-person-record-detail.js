'use client';

import * as React from 'react';

import { recordLoadMessage } from '@/lib/api-error';
import { useNavigationBack } from '@/hooks/use-navigation-back';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';

/**
 * Load a veteran or guardian detail record and wire the unsaved-changes guard.
 * Responses that arrive after the id changes, a retry starts, or the page
 * unmounts are ignored.
 *
 * @param {{ id: string | null, entityLabel: string, load: (id: string) => Promise<unknown> }} options
 */
export function usePersonRecordDetail({ id, entityLabel, load }) {
  const [record, setRecord] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [retryKey, setRetryKey] = React.useState(0);
  const [isDirty, setIsDirty] = React.useState(false);
  const loadRef = React.useRef(load);
  loadRef.current = load;

  const baseHandleGoBack = useNavigationBack();
  const {
    handleNavigation: handleGoBack,
    unsavedChangesDialogOpen,
    handleDiscardChanges,
    handleCloseDialog,
    entityType,
    setDirtyImmediate,
  } = useUnsavedChanges({
    isDirty,
    onNavigate: baseHandleGoBack,
    entityType: entityLabel,
  });

  const handleNavigationReady = React.useCallback(
    ({ isDirty: formIsDirty }) => {
      setDirtyImmediate(formIsDirty);
      setIsDirty(formIsDirty);
    },
    [setDirtyImmediate]
  );

  const retry = React.useCallback(() => {
    setRetryKey((key) => key + 1);
  }, []);

  React.useEffect(() => {
    let ignore = false;

    if (!id) {
      setError({ message: `No ${entityLabel} ID provided` });
      setLoading(false);
      return undefined;
    }

    const fetchRecord = async () => {
      try {
        setLoading(true);
        const data = await loadRef.current(id);
        if (ignore) {
          return;
        }
        setError(null);
        setRecord(data);
      } catch (err) {
        if (ignore) {
          return;
        }
        if (err?.status === 403) {
          console.error(`Failed to fetch ${entityLabel} details`, 403);
        } else {
          console.error(`Failed to fetch ${entityLabel} details:`, err);
        }
        setError({
          status: err?.status,
          message: recordLoadMessage(err, entityLabel),
        });
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchRecord();
    return () => {
      ignore = true;
    };
  }, [id, entityLabel, retryKey]);

  return {
    record,
    loading,
    error,
    retry,
    handleNavigationReady,
    handleGoBack,
    unsavedChangesDialogOpen,
    handleDiscardChanges,
    handleCloseDialog,
    entityType,
  };
}
