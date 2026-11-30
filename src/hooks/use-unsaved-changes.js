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
 * Hook for handling unsaved changes on both app navigation and browser back
 */
export function useUnsavedChanges({ isDirty, onNavigate, entityType = 'record', interceptRouter = false }) {
  const router = useRouter();
  const [unsavedChangesDialogOpen, setUnsavedChangesDialogOpen] = React.useState(false);
  const [pendingNavigation, setPendingNavigation] = React.useState(null);
  const [isFromBrowserBack, setIsFromBrowserBack] = React.useState(false);
  const isDiscardingRef = React.useRef(false);

  // For app navigation (buttons/links in the UI)
  const handleNavigation = React.useCallback(() => {
    if (isDirty) {
      setIsFromBrowserBack(false);
      setPendingNavigation(() => onNavigate);
      setUnsavedChangesDialogOpen(true);
    } else {
      onNavigate();
    }
  }, [isDirty, onNavigate]);

  // User clicked "Discard Changes"
  const handleDiscardChanges = React.useCallback(() => {
    setUnsavedChangesDialogOpen(false);
    isDiscardingRef.current = true;

    if (isFromBrowserBack) {
      window.history.back();
      setTimeout(() => {
        window.history.back();
        setTimeout(() => {
          isDiscardingRef.current = false;
        }, 100);
      }, 100);
    } else if (pendingNavigation) {
      pendingNavigation();
      setTimeout(() => {
        isDiscardingRef.current = false;
      }, 100);
    } else {
      isDiscardingRef.current = false;
    }

    setPendingNavigation(null);
    setIsFromBrowserBack(false);
  }, [isFromBrowserBack, pendingNavigation]);

  // User closed dialog - stay on current page
  const handleCloseDialog = React.useCallback(() => {
    setUnsavedChangesDialogOpen(false);
    setPendingNavigation(null);
    setIsFromBrowserBack(false);
  }, []);

  // Intercept browser back button
  React.useEffect(() => {
    if (!interceptRouter || typeof window === 'undefined') return;

    const handlePopState = () => {
      if (isDirty) {
        window.history.pushState(null, '', window.location.href);
        setIsFromBrowserBack(true);
        setPendingNavigation(null);
        setUnsavedChangesDialogOpen(true);
      } else {
        onNavigate();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isDirty, interceptRouter, onNavigate]);

  // Warn on page unload only while dirty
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

  // Intercept in-app link navigation while dirty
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
      setIsFromBrowserBack(false);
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