import * as React from 'react';
import { useRouter } from 'next/navigation';

function findInterceptableAnchor(target) {
  if (!target?.closest) {
    return null;
  }

  const candidates = [
    target.closest('a[href]'),
    target.closest('a'),
    target.closest('[href]'),
  ].filter(Boolean);

  for (const node of candidates) {
    const href = node.getAttribute?.('href');
    if (href && !href.startsWith('#')) {
      return node;
    }
  }

  return null;
}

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

  // Root-relative app routes stay interceptable even when jsdom leaves anchor.href
  // unresolved (e.g. document URL about:blank) and new URL(anchor.href) throws.
  if (href.startsWith('/') && !href.startsWith('//')) {
    return true;
  }

  if (typeof window === 'undefined') {
    return false;
  }

  let url;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return false;
  }

  if (url.origin !== window.location.origin) {
    return false;
  }

  return true;
}

function isPlainPrimaryClick(event) {
  const button = event.button ?? 0;
  if (button !== 0) {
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
  const isDirtyRef = React.useRef(isDirty);
  isDirtyRef.current = isDirty;

  const setDirtyImmediate = React.useCallback((dirty) => {
    isDirtyRef.current = Boolean(dirty);
  }, []);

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
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    const handleDocumentClick = (event) => {
      if (!isDirtyRef.current) {
        return;
      }
      if (!isPlainPrimaryClick(event)) {
        return;
      }
      if (event.target?.closest?.('[role="dialog"]')) {
        return;
      }

      const anchor = findInterceptableAnchor(event.target);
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
  }, [router]);

  return {
    handleNavigation,
    unsavedChangesDialogOpen,
    handleDiscardChanges,
    handleCloseDialog,
    entityType,
    setDirtyImmediate,
  };
}
