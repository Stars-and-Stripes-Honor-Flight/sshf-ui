import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { renderWithTheme, responsiveToken } from '@/test/theme-render';

import { GridPagination } from '@/components/core/grid/grid-pagination';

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

function renderPagination(overrides = {}) {
  const onPageChange = jest.fn();
  const onRowsPerPageChange = jest.fn();
  const props = {
    count: 250,
    page: 0,
    rowsPerPage: 100,
    onPageChange,
    onRowsPerPageChange,
    labelDisplayedRows: ({ from, to }) => `${from}\u2013${to}`,
    ...overrides,
  };
  const view = renderWithTheme(<GridPagination {...props} />);
  return { ...view, onPageChange, onRowsPerPageChange, props };
}

describe('GridPagination', () => {
  beforeEach(() => {
    installMatchMedia(false);
  });

  test('offers 25, 50, and 100 rows per page and reports the chosen size', async () => {
    const user = userEvent.setup();
    const { onRowsPerPageChange } = renderPagination();

    const select = screen.getByRole('combobox', { name: /rows per page/i });
    expect(select).toHaveTextContent('100');

    await user.click(select);
    const listbox = await screen.findByRole('listbox');
    expect(
      within(listbox)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['25', '50', '100']);

    await user.click(within(listbox).getByRole('option', { name: '25' }));
    expect(onRowsPerPageChange).toHaveBeenCalledTimes(1);
    expect(onRowsPerPageChange.mock.calls[0][0].target.value).toBe(25);
  });

  test('keeps previous and next page controls and the displayed range', async () => {
    const user = userEvent.setup();
    const { onPageChange } = renderPagination({ page: 1, rowsPerPage: 50, count: 120 });

    expect(screen.getByText('51–100')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /go to previous page/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /go to next page/i })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: /go to next page/i }));
    expect(onPageChange).toHaveBeenCalledWith(expect.anything(), 2);
  });

  test('uses labelled Prev and Next buttons on mobile with a 44px tap target', () => {
    installMatchMedia(true);
    renderPagination({ count: 80, page: 0, rowsPerPage: 25 });

    const prev = screen.getByRole('button', { name: 'Prev' });
    const next = screen.getByRole('button', { name: 'Next' });
    expect(prev).toHaveStyle({ minHeight: '44px' });
    expect(next).toHaveStyle({ minHeight: '44px' });
    const select = screen.getByRole('combobox', { name: /rows per page/i });
    expect(select).toHaveTextContent('25');
    const rowsPerPageInput = select.closest('.MuiTablePagination-input') ?? select;
    expect(responsiveToken(rowsPerPageInput, 'min-height').xs).toBe('44px');
    expect(responsiveToken(rowsPerPageInput, 'min-width').xs).toBe('44px');
    const spacer = document.querySelector('.MuiTablePagination-spacer');
    expect(spacer).not.toBeNull();
    expect(responsiveToken(spacer, 'display').xs).toBe('none');
  });
});
