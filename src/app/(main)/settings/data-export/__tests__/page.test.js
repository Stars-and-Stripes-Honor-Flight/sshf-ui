import * as React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';

import '@testing-library/jest-dom';

import { ThemeProvider } from '@mui/material/styles';

import { config } from '@/config';
import { friendlyForbiddenMessage } from '@/lib/auth/permissions';
import { downloadFullDataExport } from '@/lib/exports';
import { createTheme } from '@/styles/theme/create-theme';

import Page from '../page';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

jest.mock('@/lib/exports', () => ({
  downloadFullDataExport: jest.fn(),
  formatFullExportError: jest.fn((error) => {
    if (error?.status === 400) {
      return 'The export request was invalid. Please check your reason and try again.';
    }
    if (error?.status === 403) {
      return friendlyForbiddenMessage();
    }
    if (error?.status === 429) {
      const msg = String(error?.message || '').toLowerCase();
      if (msg.includes('in progress')) {
        const seconds = Number(error?.retryAfter);
        const waitText =
          Number.isFinite(seconds) && seconds >= 90 ? `about ${Math.ceil(seconds / 60)} minutes` : 'about a minute';
        return `A full data export is already in progress. Please wait ${waitText} and try again.`;
      }
      return 'Too many export requests. Please wait and try again.';
    }
    if (error?.status === 500) {
      return 'The server could not build the full data export. Please try again later.';
    }
    if (error?.status === 503) {
      return 'The export service is temporarily unavailable. Please try again shortly.';
    }
    if (error?.code === 'DOWNLOAD_INTERRUPTED') {
      return 'The download was interrupted before completing. Please try again.';
    }
    return 'Something went wrong while generating the export. Please try again.';
  }),
}));

const theme = createTheme({ primaryColor: 'honorFlightBlue' });

function renderPage({ mode = 'light', withNavLink = false } = {}) {
  localStorage.clear();
  return render(
    <ThemeProvider theme={theme} defaultMode={mode} storageWindow={null}>
      {withNavLink ? <a href="/settings/account">Account</a> : null}
      <Page />
    </ThemeProvider>
  );
}

function getExportTrigger() {
  return screen.getByRole('button', { name: 'Export Full Database' });
}

function getConfirmButton(dialog) {
  return within(dialog).getByRole('button', { name: 'Download Full Export' });
}

function getBusyButton(dialog) {
  return within(dialog).getByRole('button', { name: 'Generating Export…' });
}

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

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

async function openAndStartExport(user, reason = 'Annual board archive') {
  await user.click(getExportTrigger());
  const dialog = screen.getByRole('dialog');
  await user.type(within(dialog).getByRole('textbox', { name: /reason/i }), reason);
  await user.click(within(dialog).getByRole('checkbox'));
  await user.click(getConfirmButton(dialog));
  return dialog;
}

describe('Full Data Export page (/settings/data-export)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPush.mockReset();
    document.title = '';
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('frames the page as a last-resort archival export with security warnings and a link to /reports', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: /data export/i })).toBeInTheDocument();
    expect(document.title).toBe(`Data Export | ${config.site.name}`);

    expect(screen.getAllByText(/migration|archival|archive/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /reports/i })).toHaveAttribute('href', '/reports');

    expect(screen.getAllByText(/unencrypted/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/sensitive/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/google drive/i)).toBeInTheDocument();
    expect(screen.getByText(/do not email|personal devices|usb/i)).toBeInTheDocument();
    expect(screen.getByText(/delete local copies/i)).toBeInTheDocument();
    expect(screen.getByText(/logged for security purposes/i)).toBeInTheDocument();
    expect(screen.getByText(/account/i)).toBeInTheDocument();
    expect(screen.getByText(/time|timestamp/i)).toBeInTheDocument();
    expect(screen.getByText(/reason/i)).toBeInTheDocument();
    expect(screen.queryByText(/exports:admin/i)).not.toBeInTheDocument();
  });

  test('opens a confirmation dialog with warnings, SSN reminder, and friction gates without starting the export', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(getExportTrigger());

    const dialog = screen.getByRole('dialog');
    expect(downloadFullDataExport).not.toHaveBeenCalled();

    expect(within(dialog).getAllByText(/unencrypted/i).length).toBeGreaterThan(0);
    expect(within(dialog).getAllByText(/logged for security purposes/i).length).toBeGreaterThan(0);
    expect(within(dialog).getByText(/account/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/time|timestamp/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/0\s*\/\s*500/)).toBeInTheDocument();
    expect(within(dialog).getByText(/ssn|social security/i)).toBeInTheDocument();

    const reasonInput = within(dialog).getByRole('textbox', { name: /reason/i });
    const checkbox = within(dialog).getByRole('checkbox');
    const confirmButton = getConfirmButton(dialog);

    expect(reasonInput).toHaveAttribute('maxlength', '500');
    expect(checkbox).not.toBeChecked();
    expect(confirmButton).toBeDisabled();
    expect(within(dialog).getAllByText(/8 characters|at least 8/i).length).toBeGreaterThan(0);

    // Whitespace or fewer than 8 trimmed characters keeps confirm disabled even when checked.
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(confirmButton).toBeDisabled();

    await user.type(reasonInput, '   short   ');
    expect(confirmButton).toBeDisabled();

    // 8+ trimmed characters plus checkbox enables confirm.
    await user.clear(reasonInput);
    await user.type(reasonInput, 'Quarterly archive');
    expect(within(dialog).getByText(/17\s*\/\s*500/)).toBeInTheDocument();
    expect(confirmButton).toBeEnabled();

    // Unchecking the acknowledgment checkbox re-disables confirm.
    await user.click(checkbox);
    expect(confirmButton).toBeDisabled();

    // Input is clamped to 500 characters via maxLength.
    await user.click(checkbox);
    await user.clear(reasonInput);
    await user.click(reasonInput);
    await user.paste('A'.repeat(510));
    expect(reasonInput).toHaveValue('A'.repeat(500));
    expect(within(dialog).getByText(/500\s*\/\s*500/)).toBeInTheDocument();
    expect(confirmButton).toBeEnabled();

    // Cancel closes the dialog without calling downloadFullDataExport.
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(downloadFullDataExport).not.toHaveBeenCalled();
  });

  test('streams the export with trimmed reason, shows busy state, and displays export ID on completion', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    downloadFullDataExport.mockReturnValue(deferred.promise);

    renderPage();

    const dialog = await openAndStartExport(user, '  Annual board archival export  ');

    expect(downloadFullDataExport).toHaveBeenCalledTimes(1);
    expect(downloadFullDataExport).toHaveBeenCalledWith({
      reason: 'Annual board archival export',
    });

    // Busy indicator, keep-open guidance, and disabled button prevent duplicate submissions.
    expect(within(dialog).getByRole('progressbar')).toBeInTheDocument();
    expect(within(dialog).getByText(/keep this page open until the download starts/i)).toBeInTheDocument();
    expect(getBusyButton(dialog)).toBeDisabled();

    await act(async () => {
      deferred.resolve({
        filename: 'sshf-data-export-2027-01-02T15-30-00Z.zip',
        exportId: 'exp-9f8e7d6c',
      });
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const completionAlert = screen.getAllByRole('alert').find((alert) => /exp-9f8e7d6c/.test(alert.textContent || ''));
    expect(completionAlert).toBeDefined();
    expect(within(completionAlert).getByText(/delete local copies/i)).toBeInTheDocument();
  });

  test.each([
    ['400 validation error', { status: 400, message: 'Invalid reason' }, /invalid|reason/i],
    [
      '403 forbidden error',
      { status: 403, message: 'Forbidden: requires permission exports:admin' },
      /don't have access to this page/i,
    ],
    [
      '429 already in progress',
      {
        status: 429,
        message: 'A full data export is already in progress. Please try again shortly.',
        retryAfter: 60,
      },
      /already in progress.*about a minute/i,
    ],
    [
      '429 rate limit',
      { status: 429, message: 'Too many requests. Please wait and try again.' },
      /too many|wait and try again/i,
    ],
    ['500 server error', { status: 500, message: 'Failed to build export' }, /could not build|try again/i],
    [
      '503 service unavailable',
      { status: 503, message: 'Database session could not be established' },
      /temporarily unavailable/i,
    ],
    [
      'mid-stream download interruption',
      { code: 'DOWNLOAD_INTERRUPTED', message: 'Stream interrupted' },
      /interrupted/i,
    ],
  ])('keeps dialog open with inline alert and preserved reason for retry on %s', async (_label, error, pattern) => {
    const user = userEvent.setup();
    downloadFullDataExport.mockRejectedValueOnce(error).mockResolvedValueOnce({
      filename: 'sshf-data-export-2027-01-02T15-30-00Z.zip',
      exportId: 'exp-retry-ok',
    });

    renderPage();

    await openAndStartExport(user, 'Annual board archive');

    const openDialog = screen.getByRole('dialog');
    await waitFor(() => {
      const alerts = within(openDialog).getAllByRole('alert');
      expect(alerts.some((alert) => pattern.test(alert.textContent || ''))).toBe(true);
    });

    expect(within(openDialog).queryByRole('progressbar')).not.toBeInTheDocument();
    expect(within(openDialog).queryByText(/exports:admin/i)).not.toBeInTheDocument();
    expect(within(openDialog).queryByText(/localhost/i)).not.toBeInTheDocument();
    expect(within(openDialog).queryByText(/hourly/i)).not.toBeInTheDocument();

    // Reason and acknowledgment remain populated so retry is straightforward.
    expect(within(openDialog).getByRole('textbox', { name: /reason/i })).toHaveValue('Annual board archive');
    expect(within(openDialog).getByRole('checkbox')).toBeChecked();

    const retryButton = getConfirmButton(openDialog);
    expect(retryButton).toBeEnabled();
    await user.click(retryButton);

    expect(downloadFullDataExport).toHaveBeenCalledTimes(2);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText(/exp-retry-ok/)).toBeInTheDocument();
  });

  test('guards beforeunload only while the export download is in progress', async () => {
    const user = userEvent.setup();
    const tracked = trackBeforeUnload();
    const first = createDeferred();
    const second = createDeferred();
    downloadFullDataExport.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    const view = renderPage();

    expect(tracked.listeners.size).toBe(0);

    await openAndStartExport(user, 'Annual board archive');
    expect(tracked.listeners.size).toBe(1);

    const handler = [...tracked.listeners][0];
    const unloadEvent = new Event('beforeunload', { cancelable: true });
    const result = handler(unloadEvent);
    expect(unloadEvent.defaultPrevented || unloadEvent.returnValue === '' || result === '').toBe(true);

    // Removed after resolution.
    await act(async () => {
      first.resolve({ filename: 'sshf-data-export.zip', exportId: 'exp-done' });
    });
    await waitFor(() => {
      expect(tracked.listeners.size).toBe(0);
    });

    // Removed after rejection.
    await openAndStartExport(user, 'Second export attempt');
    expect(tracked.listeners.size).toBe(1);
    await act(async () => {
      second.reject({ status: 500, message: 'Failed to build export' });
    });
    await waitFor(() => {
      expect(tracked.listeners.size).toBe(0);
    });

    // Removed on unmount while busy.
    const third = createDeferred();
    downloadFullDataExport.mockReturnValueOnce(third.promise);
    const dialog = screen.getByRole('dialog');
    await user.click(getConfirmButton(dialog));
    expect(tracked.listeners.size).toBe(1);
    view.unmount();
    expect(tracked.listeners.size).toBe(0);

    tracked.restore();
  });

  test('intercepts in-app link clicks only while an export is in progress', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    downloadFullDataExport.mockReturnValue(deferred.promise);

    renderPage({ withNavLink: true });

    const navLink = screen.getByRole('link', { name: 'Account' });

    // Idle click is not intercepted.
    const idleClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    navLink.dispatchEvent(idleClick);
    expect(idleClick.defaultPrevented).toBe(false);
    expect(screen.queryByRole('dialog', { name: /unsaved|leave/i })).not.toBeInTheDocument();

    // Start export so the guard becomes active.
    await openAndStartExport(user, 'Annual board archive');

    let busyClick;
    act(() => {
      busyClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      navLink.dispatchEvent(busyClick);
    });
    expect(busyClick.defaultPrevented).toBe(true);
    expect(mockPush).not.toHaveBeenCalled();

    const leaveDialog = await screen.findByRole('dialog', { name: /leave during export/i });
    expect(within(leaveDialog).getByText(/cancels the export.*nothing will be saved/i)).toBeInTheDocument();
    await user.click(within(leaveDialog).getByRole('button', { name: 'Stay on page' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /leave during export/i })).not.toBeInTheDocument();
    });
    expect(mockPush).not.toHaveBeenCalled();

    act(() => {
      const confirmLeaveClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      navLink.dispatchEvent(confirmLeaveClick);
    });
    const reopenLeaveDialog = await screen.findByRole('dialog', { name: /leave during export/i });
    await user.click(within(reopenLeaveDialog).getByRole('button', { name: 'Leave page' }));
    expect(mockPush).toHaveBeenCalledWith('/settings/account');

    await act(async () => {
      deferred.resolve({ filename: 'sshf-data-export.zip', exportId: 'exp-cleanup' });
    });
  });

  test('does not intercept browser Back while an export is in progress', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred();
    downloadFullDataExport.mockReturnValue(deferred.promise);

    window.history.pushState({ marker: 'floor' }, '', '/settings/account');
    window.history.pushState({ marker: 'export' }, '', '/settings/data-export');

    renderPage();
    await openAndStartExport(user, 'Annual board archive');

    let popCount = 0;
    const handlePop = () => {
      popCount += 1;
    };
    window.addEventListener('popstate', handlePop);

    try {
      act(() => {
        window.history.back();
      });

      await waitFor(() => {
        expect(popCount).toBe(1);
        expect(window.location.pathname).toBe('/settings/account');
      });
      expect(screen.queryByRole('dialog', { name: /leave during export/i })).not.toBeInTheDocument();
    } finally {
      window.removeEventListener('popstate', handlePop);
    }

    await act(async () => {
      deferred.resolve({ filename: 'sshf-data-export.zip', exportId: 'exp-back' });
    });
  });

  test('has no accessibility violations on the page or in the open confirmation dialog', async () => {
    const user = userEvent.setup();
    const { container, baseElement } = renderPage();

    const pageResults = await axe(container);
    expect(pageResults).toHaveNoViolations();

    await user.click(getExportTrigger());
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const dialogResults = await axe(baseElement);
    expect(dialogResults).toHaveNoViolations();
  });

  test.each(['light', 'dark'])(
    'renders warning banners cleanly in %s mode without hardcoded light-only hex fills',
    (mode) => {
      renderPage({ mode });

      const warningAlerts = screen.getAllByRole('alert');
      expect(warningAlerts.length).toBeGreaterThan(0);

      if (mode === 'dark') {
        for (const alert of warningAlerts) {
          const { backgroundColor } = getComputedStyle(alert);
          expect(backgroundColor).not.toBe('rgb(255, 255, 255)');
          expect(backgroundColor).not.toBe('rgb(255, 244, 229)');
          expect(backgroundColor).not.toBe('rgb(254, 243, 199)');
        }
      }
    }
  );
});
