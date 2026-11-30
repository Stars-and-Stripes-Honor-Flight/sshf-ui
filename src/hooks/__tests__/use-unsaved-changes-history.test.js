/**
 * Browser Back for useUnsavedChanges, modeled on Next.js 15.5 App Router
 * (node_modules/next/dist/client/components/app-router.js).
 *
 * A real Back is not a synthetic popstate on an unchanged URL. The browser
 * pops first, then listeners run. Next's onPopState restores whatever entry
 * it landed on when event.state.__NA is set, and its pushState patch copies
 * __NA onto foreign entries (and restores immediately unless the pushed state
 * already has __NA). These tests drive history.pushState / history.back.
 *
 * Flight, veteran, and guardian details all pass interceptRouter and an
 * onNavigate that calls history.back() (useNavigationBack).
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';

import { useUnsavedChanges } from '../use-unsaved-changes';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

const SENTINEL_KEY = '__sshfUnsavedSentinel';

function installNextAppRouterHistory() {
  const originalPushState = window.history.pushState.bind(window.history);
  const originalReplaceState = window.history.replaceState.bind(window.history);
  const restores = [];
  const pops = [];

  const copyNextJsInternalHistoryState = (data) => {
    const next = data == null ? {} : { ...data };
    const currentState = window.history.state;
    if (currentState?.__NA) {
      next.__NA = currentState.__NA;
    }
    if (currentState?.__PRIVATE_NEXTJS_INTERNALS_TREE) {
      next.__PRIVATE_NEXTJS_INTERNALS_TREE = currentState.__PRIVATE_NEXTJS_INTERNALS_TREE;
    }
    return next;
  };

  const applyUrlFromHistoryPushReplace = (url) => {
    restores.push(String(url));
  };

  window.history.pushState = function pushState(data, unused, url) {
    if (data?.__NA || data?._N) {
      return originalPushState(data, unused, url);
    }
    const next = copyNextJsInternalHistoryState(data);
    if (url) {
      applyUrlFromHistoryPushReplace(url);
    }
    return originalPushState(next, unused, url);
  };

  window.history.replaceState = function replaceState(data, unused, url) {
    if (data?.__NA || data?._N) {
      return originalReplaceState(data, unused, url);
    }
    const next = copyNextJsInternalHistoryState(data);
    if (url) {
      applyUrlFromHistoryPushReplace(url);
    }
    return originalReplaceState(next, unused, url);
  };

  const onPopState = (event) => {
    if (!event.state) {
      pops.push({ kind: 'ignored-null' });
      return;
    }
    if (!event.state.__NA) {
      pops.push({ kind: 'reload' });
      return;
    }
    pops.push({
      kind: 'restore',
      path: `${window.location.pathname}${window.location.search}`,
    });
  };

  window.addEventListener('popstate', onPopState);

  return {
    restores,
    pops,
    uninstall() {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
      window.removeEventListener('popstate', onPopState);
    },
  };
}

let sequence = 0;

function placeOnDetailsPage() {
  sequence += 1;
  const listMarker = `list-${sequence}`;
  const listPath = `/flights?seq=${sequence}`;
  const detailsPath = `/flights/details?id=flight-214&seq=${sequence}`;

  window.history.pushState({ __NA: true, marker: `floor-${sequence}` }, '', `/floor-${sequence}`);
  window.history.pushState({ __NA: true, marker: listMarker }, '', listPath);
  window.history.pushState(
    {
      __NA: true,
      marker: 'details',
      __PRIVATE_NEXTJS_INTERNALS_TREE: { page: 'details' },
    },
    '',
    detailsPath
  );

  return { listMarker, listPath, detailsPath };
}

function here() {
  return `${window.location.pathname}${window.location.search}`;
}

function HistoryHarness({ isDirty }) {
  const guard = useUnsavedChanges({
    isDirty,
    onNavigate: () => {
      window.history.back();
    },
    entityType: 'flight',
    interceptRouter: true,
  });

  return (
    <UnsavedChangesDialog
      open={guard.unsavedChangesDialogOpen}
      onClose={guard.handleCloseDialog}
      onDiscard={guard.handleDiscardChanges}
      entityType={guard.entityType}
    />
  );
}

describe('useUnsavedChanges browser history (Next.js App Router)', () => {
  let nextHistory;

  beforeEach(() => {
    nextHistory = null;
  });

  afterEach(() => {
    nextHistory?.uninstall();
  });

  function renderOnDetails(isDirty) {
    const placed = placeOnDetailsPage();
    nextHistory = installNextAppRouterHistory();
    const view = render(<HistoryHarness isDirty={isDirty} />);
    return { ...placed, view };
  }

  test('dirty Back opens the dialog and stays on this page', async () => {
    const { detailsPath } = renderOnDetails(true);

    window.history.back();

    expect(await screen.findByRole('dialog', { name: /unsaved changes/i })).toBeInTheDocument();
    expect(here()).toBe(detailsPath);
    expect(nextHistory.pops.some((pop) => pop.kind === 'restore' && pop.path !== detailsPath)).toBe(false);
    expect(nextHistory.pops.some((pop) => pop.kind === 'reload')).toBe(false);
  });

  test('Cancel stays on this page and another Back is still guarded', async () => {
    const user = userEvent.setup();
    const { detailsPath } = renderOnDetails(true);

    window.history.back();
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(here()).toBe(detailsPath);

    window.history.back();

    expect(await screen.findByRole('dialog', { name: /unsaved changes/i })).toBeInTheDocument();
    expect(here()).toBe(detailsPath);
  });

  test('Discard Changes lands on the previous page', async () => {
    const user = userEvent.setup();
    const { listMarker, listPath } = renderOnDetails(true);

    window.history.back();
    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => {
      expect(here()).toBe(listPath);
    });
    expect(window.history.state?.marker).toBe(listMarker);
    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
  });

  test('clean Back navigates to the previous page in one pop and adds no entries', async () => {
    const { listMarker, listPath } = renderOnDetails(false);
    let pops = 0;
    const countPop = () => {
      pops += 1;
    };
    window.addEventListener('popstate', countPop);

    window.history.back();

    await waitFor(() => {
      expect(here()).toBe(listPath);
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(pops).toBe(1);
    expect(window.history.state?.marker).toBe(listMarker);
    expect(window.history.state?.[SENTINEL_KEY]).toBeUndefined();
    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(nextHistory.restores).toEqual([]);

    window.removeEventListener('popstate', countPop);
  });

  test('after the page is clean again, one Back reaches the previous page', async () => {
    const { listMarker, listPath, view } = renderOnDetails(true);

    view.rerender(<HistoryHarness isDirty={false} />);

    await waitFor(() => {
      expect(window.history.state?.[SENTINEL_KEY]).toBeUndefined();
      expect(window.history.state?.marker).toBe('details');
    });

    let pops = 0;
    const countPop = () => {
      pops += 1;
    };
    window.addEventListener('popstate', countPop);
    window.history.back();

    await waitFor(() => {
      expect(here()).toBe(listPath);
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(pops).toBe(1);
    expect(window.history.state?.marker).toBe(listMarker);
    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();

    window.removeEventListener('popstate', countPop);
  });
});
