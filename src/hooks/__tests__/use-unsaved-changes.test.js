import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';

import { useUnsavedChanges } from '../use-unsaved-changes';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

/**
 * beforeunload listeners currently registered through window.
 * The hook should add one only while dirty, and remove it when clean or unmounted.
 */
function trackBeforeUnload() {
  const listeners = new Set();
  const originalAdd = window.addEventListener.bind(window);
  const originalRemove = window.removeEventListener.bind(window);
  const addSpy = jest.spyOn(window, 'addEventListener').mockImplementation((type, handler, options) => {
    if (type === 'beforeunload') {
      listeners.add(handler);
    }
    return originalAdd(type, handler, options);
  });
  const removeSpy = jest.spyOn(window, 'removeEventListener').mockImplementation((type, handler, options) => {
    if (type === 'beforeunload') {
      listeners.delete(handler);
    }
    return originalRemove(type, handler, options);
  });

  return {
    listeners,
    restore() {
      addSpy.mockRestore();
      removeSpy.mockRestore();
    },
  };
}

function GuardedLinks({ isDirty, onNavigate = jest.fn() }) {
  const guard = useUnsavedChanges({
    isDirty,
    onNavigate,
    entityType: 'record',
  });

  return (
    <>
      <UnsavedChangesDialog
        open={guard.unsavedChangesDialogOpen}
        onClose={guard.handleCloseDialog}
        onDiscard={guard.handleDiscardChanges}
        entityType={guard.entityType}
      />
      <a href="/search">Search</a>
      <a href="https://example.com/docs">Outside</a>
      <a href="/roster.csv" download>Download roster</a>
      <a href="/veterans" target="_blank">Open veterans</a>
    </>
  );
}

describe('useUnsavedChanges beforeunload', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('does not register beforeunload while clean', () => {
    const tracked = trackBeforeUnload();
    render(<GuardedLinks isDirty={false} />);

    expect(tracked.listeners.size).toBe(0);
    tracked.restore();
  });

  test('registers beforeunload while dirty and blocks the unload', () => {
    const tracked = trackBeforeUnload();
    render(<GuardedLinks isDirty />);

    expect(tracked.listeners.size).toBe(1);
    const handler = [...tracked.listeners][0];
    const event = new Event('beforeunload', { cancelable: true });
    const result = handler(event);

    expect(event.defaultPrevented || event.returnValue === '' || result === '').toBe(true);
    tracked.restore();
  });

  test('removes beforeunload when the form becomes clean', () => {
    const tracked = trackBeforeUnload();
    const view = render(<GuardedLinks isDirty />);
    view.rerender(<GuardedLinks isDirty={false} />);

    expect(tracked.listeners.size).toBe(0);
    tracked.restore();
  });

  test('removes beforeunload on unmount', () => {
    const tracked = trackBeforeUnload();
    const view = render(<GuardedLinks isDirty />);
    view.unmount();

    expect(tracked.listeners.size).toBe(0);
    tracked.restore();
  });
});

describe('useUnsavedChanges in-app link clicks', () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  test('opens the unsaved changes dialog for a same-app link and discards to that href', async () => {
    const user = userEvent.setup();
    render(<GuardedLinks isDirty />);

    await user.click(screen.getByRole('link', { name: 'Search' }));

    expect(await screen.findByRole('dialog', { name: /unsaved changes/i })).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();

    await user.click(screen.getByRole('link', { name: 'Search' }));
    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    expect(mockPush).toHaveBeenCalledWith('/search');
  });

  test('follows a same-app link without a dialog when clean', async () => {
    const user = userEvent.setup();
    render(<GuardedLinks isDirty={false} />);

    const link = screen.getByRole('link', { name: 'Search' });
    let defaultPrevented = true;
    link.addEventListener('click', (event) => {
      defaultPrevented = event.defaultPrevented;
    });
    await user.click(link);

    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
    expect(defaultPrevented).toBe(false);
  });

  test('does not intercept external, download, new-tab, or modified clicks', () => {
    render(<GuardedLinks isDirty />);

    const cases = [
      screen.getByRole('link', { name: 'Outside' }),
      screen.getByRole('link', { name: 'Download roster' }),
      screen.getByRole('link', { name: 'Open veterans' }),
    ];

    cases.forEach((link) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      link.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    const search = screen.getByRole('link', { name: 'Search' });
    const modified = [
      { ctrlKey: true },
      { metaKey: true },
      { button: 1 },
    ];
    modified.forEach((init) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
      search.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    const aux = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
    search.dispatchEvent(aux);
    expect(aux.defaultPrevented).toBe(false);
    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
  });
});

function here() {
  return `${window.location.pathname}${window.location.search}`;
}

describe('useUnsavedChanges browser Back (not intercepted)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('clean Back moves exactly one history entry and does not call onNavigate from the hook', async () => {
    const onNavigate = jest.fn();
    const listPath = '/flights?browser-back-test';
    const detailsPath = '/flights/details?id=1&browser-back-test';

    window.history.pushState({ marker: 'floor' }, '', '/floor-browser-back-test');
    window.history.pushState({ marker: 'list' }, '', listPath);
    window.history.pushState({ marker: 'details' }, '', detailsPath);

    render(<GuardedLinks isDirty={false} onNavigate={onNavigate} />);

    let popCount = 0;
    const countPop = () => {
      popCount += 1;
    };
    window.addEventListener('popstate', countPop);

    expect(here()).toBe(detailsPath);
    act(() => {
      window.history.back();
    });

    await waitFor(() => {
      expect(popCount).toBe(1);
      expect(here()).toBe(listPath);
    });
    expect(onNavigate).not.toHaveBeenCalled();

    window.removeEventListener('popstate', countPop);
  });

  test('dirty Back does not open the unsaved changes dialog', () => {
    const listPath = '/flights?browser-back-test';
    const detailsPath = '/flights/details?id=1&browser-back-test';

    window.history.pushState({ marker: 'floor' }, '', '/floor-browser-back-test');
    window.history.pushState({ marker: 'list' }, '', listPath);
    window.history.pushState({ marker: 'details' }, '', detailsPath);

    render(<GuardedLinks isDirty />);
    window.history.back();

    expect(screen.queryByRole('dialog', { name: /unsaved changes/i })).not.toBeInTheDocument();
  });
});

describe('useUnsavedChanges source', () => {
  test('ends with a trailing newline', () => {
    const source = fs.readFileSync(path.join(__dirname, '../use-unsaved-changes.js'));
    expect(source.subarray(-1)).toEqual(Buffer.from('\n'));
  });
});
