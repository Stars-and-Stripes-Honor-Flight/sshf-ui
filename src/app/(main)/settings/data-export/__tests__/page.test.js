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
      if (msg.includes('progress')) {
        return 'Another full data export is already in progress. Please wait for it to finish.';
      }
      return 'You have reached the hourly rate limit for full data exports. Please try again later.';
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

function renderPage({ mode = 'light' } = {}) {
  localStorage.clear();
  return render(
    <ThemeProvider theme={theme} defaultMode={mode} storageWindow={null}>
      <Page />
    </ThemeProvider>
  );
}

function getExportTrigger() {
  return screen.getByRole('button', { name: /export|download/i });
}

function getConfirmButton(dialog) {
  return within(dialog).getByRole('button', { name: /confirm|download|start export|export/i });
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

describe('Full Data Export page (/settings/data-export)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    document.title = '';
  });

  test('frames the page as a last-resort archival export with security warnings and a link to /reports', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: /data export/i })).toBeInTheDocument();
    expect(document.title).toBe(`Data Export | ${config.site.name}`);

    expect(screen.getByText(/migration|archival|archive/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /reports/i })).toHaveAttribute('href', '/reports');

    expect(screen.getByText(/unencrypted/i)).toBeInTheDocument();
    expect(screen.getByText(/sensitive/i)).toBeInTheDocument();
    expect(screen.getByText(/google drive/i)).toBeInTheDocument();
    expect(screen.getByText(/do not email|personal devices|usb/i)).toBeInTheDocument();
    expect(screen.getByText(/delete local copies/i)).toBeInTheDocument();
    expect(screen.getByText(/logged in multiple locations|multiple locations/i)).toBeInTheDocument();
    expect(screen.queryByText(/exports:admin/i)).not.toBeInTheDocument();
  });

  test('opens a confirmation dialog with warnings, SSN reminder, and friction gates without starting the export', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(getExportTrigger());

    const dialog = screen.getByRole('dialog');
    expect(downloadFullDataExport).not.toHaveBeenCalled();

    expect(within(dialog).getByText(/unencrypted/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/multiple locations/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/0\s*\/\s*500/)).toBeInTheDocument();
    expect(within(dialog).getByText(/ssn|social security/i)).toBeInTheDocument();

    const reasonInput = within(dialog).getByRole('textbox', { name: /reason/i });
    const checkbox = within(dialog).getByRole('checkbox');
    const confirmButton = getConfirmButton(dialog);

    expect(checkbox).not.toBeChecked();
    expect(confirmButton).toBeDisabled();
    expect(within(dialog).getByText(/8 characters|at least 8/i)).toBeInTheDocument();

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

    // Exceeding 500 characters is either clamped or blocks submission.
    await user.click(checkbox);
    await user.clear(reasonInput);
    await user.click(reasonInput);
    await user.paste('A'.repeat(510));
    if (reasonInput.value.length > 500) {
      expect(confirmButton).toBeDisabled();
    } else {
      expect(reasonInput.value.length).toBeLessThanOrEqual(500);
    }

    // Cancel closes the dialog without calling downloadFullDataExport.
    await user.click(within(dialog).getByRole('button', { name: /cancel/i }));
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

    await user.click(getExportTrigger());
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByRole('textbox', { name: /reason/i }), '  Annual board archival export  ');
    await user.click(within(dialog).getByRole('checkbox'));
    await user.click(getConfirmButton(dialog));

    expect(downloadFullDataExport).toHaveBeenCalledTimes(1);
    expect(downloadFullDataExport).toHaveBeenCalledWith({
      reason: 'Annual board archival export',
    });

    // Busy indicator visible and duplicate submission prevented.
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(getConfirmButton(dialog)).toBeDisabled();

    await act(async () => {
      deferred.resolve({
        filename: 'sshf-data-export-2027-01-02T15-30-00Z.zip',
        exportId: 'exp-9f8e7d6c',
      });
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText(/exp-9f8e7d6c/)).toBeInTheDocument();
    expect(screen.getByText(/delete local copies/i)).toBeInTheDocument();
  });

  test.each([
    ['400 validation error', { status: 400, message: 'Invalid reason' }, /invalid|reason/i],
    [
      '403 forbidden error',
      { status: 403, message: 'Forbidden: requires permission exports:admin' },
      /don't have access to this page/i,
    ],
    ['429 already in progress', { status: 429, message: 'An export is already in progress' }, /already in progress/i],
    ['429 hourly rate limit', { status: 429, message: 'Hourly rate limit exceeded' }, /rate limit/i],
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
  ])('renders a safe inline alert and allows retry on %s', async (_label, error, pattern) => {
    const user = userEvent.setup();
    downloadFullDataExport.mockRejectedValueOnce(error);

    renderPage();

    await user.click(getExportTrigger());
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByRole('textbox', { name: /reason/i }), 'Annual board archive');
    await user.click(within(dialog).getByRole('checkbox'));
    await user.click(getConfirmButton(dialog));

    await waitFor(() => {
      const alerts = screen.getAllByRole('alert');
      expect(alerts.some((alert) => pattern.test(alert.textContent || ''))).toBe(true);
    });
    expect(screen.queryByText(/exports:admin/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/localhost/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    // User can retry after an error.
    const openDialog = screen.queryByRole('dialog');
    const retryButton = openDialog ? getConfirmButton(openDialog) : getExportTrigger();
    expect(retryButton).toBeEnabled();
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
