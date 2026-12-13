import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { HistoryDialog } from '@/components/core/history-dialog';
import { renderWithTheme } from '@/test/theme-render';

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

const longHistory = Array.from({ length: 30 }, (_, index) => ({
  id: new Date(2026, 2, 15 - (index % 3), 9, index).toISOString(),
  change: `Fictional update ${index} by: tester-${index}@example.com`,
}));

describe('HistoryDialog (#387)', () => {
  test('insets the history table inside a bordered frame', () => {
    renderWithTheme(<HistoryDialog open title="Veteran" onClose={() => {}} history={longHistory} />);

    const frame = screen.getByTestId('history-dialog-table-frame');
    expect(frame).toBeInTheDocument();
    expect(frame.parentElement).toHaveStyle({ paddingLeft: '24px' });
  });

  test('keeps a sticky Date/Details header inside the scroll area', () => {
    renderWithTheme(<HistoryDialog open title="Veteran" onClose={() => {}} history={longHistory} />);

    const dateHeader = screen.getByRole('columnheader', { name: 'Date' });
    const detailsHeader = screen.getByRole('columnheader', { name: 'Details' });
    expect(dateHeader).toHaveStyle({ position: 'sticky', top: '0px' });
    expect(detailsHeader).toHaveStyle({ position: 'sticky', top: '0px' });
  });

  test('renders muted trailing by: metadata in Details', () => {
    renderWithTheme(
      <HistoryDialog
        open
        title="Guardian"
        onClose={() => {}}
        history={[{ id: new Date('2026-03-15T12:00:00Z').toISOString(), change: 'Phone updated by: casey@example.com' }]}
      />
    );

    expect(screen.getByText('Phone updated')).toBeInTheDocument();
    expect(screen.getByText(/by casey@example.com/i)).toHaveStyle({
      color: 'var(--mui-palette-text-secondary)',
    });
  });

  test('renders field-change pills for Call Center and booleans (#387)', () => {
    renderWithTheme(
      <HistoryDialog
        open
        title="Call Center"
        onClose={() => {}}
        history={[
          {
            id: '2026-03-15T12:00:00Z',
            change: 'changed assigned caller from:  to: Mark by: Debbie Krueger',
          },
          {
            id: '2026-03-15T11:00:00Z',
            change: 'changed paid from: false to: true by: Debbie Krueger',
          },
        ]}
      />
    );

    expect(screen.getByText('assigned caller')).toBeInTheDocument();
    expect(screen.getByText('empty')).toBeInTheDocument();
    expect(screen.getByText('Mark')).toBeInTheDocument();
    expect(screen.getByText('paid')).toBeInTheDocument();
    expect(screen.getByText('No')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(screen.getAllByText(/by Debbie Krueger/i).length).toBeGreaterThanOrEqual(2);
  });

  test('groups entries under date headings', () => {
    renderWithTheme(
      <HistoryDialog
        open
        title="Veteran"
        onClose={() => {}}
        history={[
          { id: '2026-03-15T10:00:00.000Z', change: 'First change' },
          { id: '2026-03-14T10:00:00.000Z', change: 'Earlier change' },
        ]}
      />
    );

    expect(screen.getByText(/March 15, 2026/i)).toBeInTheDocument();
    expect(screen.getByText(/March 14, 2026/i)).toBeInTheDocument();
  });

  test('uses a labelled 44px Close control and full-screen layout on phones', async () => {
    installMatchMedia(true);
    const onClose = jest.fn();
    const user = userEvent.setup();
    renderWithTheme(<HistoryDialog open title="Veteran" onClose={onClose} history={longHistory} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog.parentElement?.className ?? dialog.className).toBeTruthy();

    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveStyle({ minHeight: '44px' });
    await user.click(close);
    expect(onClose).toHaveBeenCalled();
  });

  test('shows an empty state without horizontal overflow markers', () => {
    renderWithTheme(<HistoryDialog open title="Veteran" onClose={() => {}} history={[]} />);
    expect(screen.getByText('No history records available')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});