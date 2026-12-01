import * as React from 'react';
import { useRouter } from 'next/navigation';

function isInterceptableLink(anchor) {
  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#')) {
    return false;
  }
  if (anchor.hasAttribute('download')) {
    return false;
  }
  if (anchor.target === '_blank') {
    return false;
  }

  let url;
  try {
    url = new URL(anchor.href);
  } catch {
    return false;
  }

  if (typeof window !== 'undefined' && url.origin !== window.location.origin) {
    return false;
  }

  return true;
}

function isPlainPrimaryClick(event) {
  if (event.button !== 0) {
    return false;
  }
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    return false;
  }
  return true;
}

/**
 * Hook for unsaved changes: in-app link guarding, explicit back/leave via handleNavigation,
 * and beforeunload while dirty. Browser Back is not intercepted.
 */
export function useUnsavedChanges({ isDirty, onNavigate, entityType = 'record' }) {
  const router = useRouter();
  const [unsavedChangesDialogOpen, setUnsavedChangesDialogOpen] = React.useState(false);
  const [pendingNavigation, setPendingNavigation] = React.useState(null);
  const isDiscardingRef = React.useRef(false);

  const handleNavigation = React.useCallback(() => {
    if (isDirty) {
      setPendingNavigation(() => onNavigate);
      setUnsavedChangesDialogOpen(true);
    } else {
      onNavigate();
    }
  }, [isDirty, onNavigate]);

  const handleDiscardChanges = React.useCallback(() => {
    setUnsavedChangesDialogOpen(false);
    isDiscardingRef.current = true;

    if (pendingNavigation) {
      pendingNavigation();
      setTimeout(() => {
        isDiscardingRef.current = false;
      }, 100);
    } else {
      isDiscardingRef.current = false;
    }

    setPendingNavigation(null);
  }, [pendingNavigation]);

  const handleCloseDialog = React.useCallback(() => {
    setUnsavedChangesDialogOpen(false);
    setPendingNavigation(null);
  }, []);

  React.useEffect(() => {
    if (!isDirty || typeof window === 'undefined') {
      return undefined;
    }

    const handleBeforeUnload = (event) => {
      if (isDiscardingRef.current) {
        return;
      }
      event.preventDefault();
      event.returnValue = '';
      return '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty]);

  React.useEffect(() => {
    if (!isDirty || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    const handleDocumentClick = (event) => {
      if (!isPlainPrimaryClick(event)) {
        return;
      }
      if (event.target?.closest?.('[role="dialog"]')) {
        return;
      }

      const anchor = event.target?.closest?.('a[href]');
      if (!anchor || !isInterceptableLink(anchor)) {
        return;
      }

      const href = anchor.getAttribute('href');
      event.preventDefault();
      event.stopPropagation();
      setPendingNavigation(() => () => {
        router.push(href);
      });
      setUnsavedChangesDialogOpen(true);
    };

    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, [isDirty, router]);

  return {
    handleNavigation,
    unsavedChangesDialogOpen,
    handleDiscardChanges,
    handleCloseDialog,
    entityType,
  };
}
