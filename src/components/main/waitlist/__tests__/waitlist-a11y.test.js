import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { emotionCss, renderWithTheme, responsiveToken } from '@/test/theme-render';
import { DataTable } from '@/components/core/data-table';
import { WaitlistFutureStatusActivate } from '@/components/main/waitlist/waitlist-future-status-activate';
import { WaitlistMobileCard } from '@/components/main/waitlist/waitlist-mobile-card';
import { waitlistTableColumns } from '@/components/main/waitlist/waitlist-item';

jest.mock('@/lib/api', () => ({
  api: { activateFutureStatus: jest.fn() },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

const entry = {
  id: 'vet-1',
  name: 'Finley Demoson',
  age: 91,
  city: 'Waukesha',
  appdate: '2024-03-14',
  birth_date: '1935-02-03',
  prefs: 'PrefersAisleSeatWithoutSpacesSoTheNoteCannotSetTheTableWidth',
  status: 'Active',
  vet_type: 'Korea',
  group: '923-3',
  pairings: [{ id: 'grd-1', name: 'Jamie Testcase' }],
};

function installDesktop() {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
}

function cssText(element) {
  return emotionCss(element)
    .map((rule) => rule.text)
    .join('\n');
}

describe('Waitlist contrast, width, and touch targets', () => {
  test('uses the dark accent for links, the cancel button, and the future-status field', async () => {
    const user = userEvent.setup();
    renderWithTheme(<WaitlistFutureStatusActivate />);
    await user.click(screen.getByRole('button', { name: 'Activate Future Status' }));

    const dialog = await screen.findByRole('dialog', { name: /activate future status/i });
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    const cancelCss = cssText(cancel);
    expect(cancelCss).toContain('#93c5fd');
    expect(cancelCss).toMatch(/text-primary|neutral-900|#121517|var\(--mui-palette-text-primary\)/);

    const field = within(dialog).getByRole('combobox', { name: /future status/i });
    const fieldCss = cssText(field.closest('.MuiFormControl-root'));
    expect(fieldCss).toContain('#93c5fd');
    expect(fieldCss).toContain('Mui-focused');

    const icon = dialog.querySelector('.MuiAlert-icon');
    expect(cssText(icon.closest('.MuiAlert-root'))).toContain('#0d6d91');

    const fieldRoot = field.closest('.MuiInputBase-root');
    expect(responsiveToken(fieldRoot, '--Input-minHeight')).toMatchObject({ xs: '44px', md: '40px' });
    expect(responsiveToken(fieldRoot, 'min-height')).toMatchObject({ xs: '44px', md: '40px' });
  });

  test('keeps the desktop table inside its container and wraps notes', () => {
    installDesktop();
    renderWithTheme(
      <DataTable
        columns={waitlistTableColumns('veterans')}
        hover
        rows={[{ id: 'row-1', entry, position: 1 }]}
        stickyTop
        sx={{ width: '100%', tableLayout: 'fixed' }}
      />
    );

    const table = screen.getByRole('table');
    expect(table).toHaveStyle({ width: '100%', tableLayout: 'fixed' });

    const headers = screen.getAllByRole('columnheader');
    const widths = headers.map((header) => {
      const match = cssText(header).match(/width:\s*(\d+)%/);
      return match ? Number(match[1]) : 0;
    });
    expect(widths.reduce((sum, width) => sum + width, 0)).toBe(100);
    expect(screen.queryByRole('columnheader', { name: 'Birth Date' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Notes' })).toBeInTheDocument();
    expect(cssText(screen.getByRole('columnheader', { name: 'Group' }))).toContain('overflow-wrap: normal');
    expect(cssText(screen.getByRole('link', { name: 'Jamie Testcase' }))).toContain('word-break: normal');
    const notes = screen.getByText(entry.prefs);
    expect(notes).not.toHaveAttribute('title');
    expect(cssText(notes)).not.toMatch(/overflow-wrap:\s*anywhere/);
    expect(cssText(notes)).not.toMatch(/word-break:\s*break-all/);
    expect(cssText(notes)).toMatch(/overflow-wrap:\s*normal/);
    expect(cssText(notes)).toMatch(/word-break:\s*normal/);
    expect(cssText(notes)).toMatch(/white-space:\s*normal/);

    const guardian = screen.getByRole('link', { name: 'Jamie Testcase' });
    expect(cssText(guardian)).toContain('#93c5fd');
    expect(cssText(screen.getByRole('link', { name: 'Finley Demoson' }))).toContain('#93c5fd');
  });

  test('always keeps Notes as the last column with the veteran width budget', () => {
    const columns = waitlistTableColumns('veterans');
    const notes = columns.at(-1);
    expect(notes.name).toBe('Notes');
    expect(notes.width).toBe('22%');
    const widths = columns.map((column) => Number.parseInt(column.width, 10));
    expect(widths.reduce((sum, width) => sum + width, 0)).toBe(100);
  });

  test('uses the guardian width budget with Notes last', () => {
    const columns = waitlistTableColumns('guardians');
    expect(columns.at(-1).name).toBe('Notes');
    expect(columns.at(-1).width).toBe('26%');
    const widths = columns.map((column) => Number.parseInt(column.width, 10));
    expect(widths.reduce((sum, width) => sum + width, 0)).toBe(100);
  });

  test('gives card pairing links a 44px target', () => {
    renderWithTheme(<WaitlistMobileCard entry={entry} type="veterans" position={1} />);
    const pairing = screen.getByRole('link', { name: 'Jamie Testcase' });
    expect(pairing).toHaveStyle({ minHeight: '44px', display: 'inline-flex' });
  });
});
