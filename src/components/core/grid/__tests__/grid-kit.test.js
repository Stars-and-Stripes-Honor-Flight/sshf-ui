import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { emotionCss, renderWithTheme, responsiveToken } from '@/test/theme-render';

import { DataTable } from '@/components/core/data-table';
import { GridCardList } from '@/components/core/grid/grid-card-list';
import { GridChrome } from '@/components/core/grid/grid-chrome';
import { GridFiltersButton, GridSegmentedToggle, GridToolbarSelect } from '@/components/core/grid';
import { GridFiltersSheet } from '@/components/core/grid/grid-filters-sheet';
import { GridResultStrip } from '@/components/core/grid/grid-result-strip';
import { GridSearchField } from '@/components/core/grid/grid-search-field';
import { GridShell } from '@/components/core/grid/grid-shell';
import { GridSkeleton } from '@/components/core/grid/grid-skeleton';
import { GridToolbar } from '@/components/core/grid/grid-toolbar';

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

function cssIncludes(element, snippet) {
  return emotionCss(element).some((rule) => rule.text.includes(snippet));
}

describe('Grid chrome', () => {
  test('outlinedCard variant wraps chrome in a non-sticky outlined card', () => {
    installMatchMedia(false);
    const { container } = render(
      <GridShell>
        <GridChrome variant="outlinedCard">
          <p>Toolbar</p>
        </GridChrome>
      </GridShell>
    );

    const card = container.querySelector('.MuiCard-root');
    expect(card).toBeInTheDocument();
    const chrome = container.querySelector('[data-grid-chrome]');
    expect(chrome).toHaveAttribute('data-sticky', 'false');
    expect(chrome).toHaveStyle({ position: 'static' });
  });

  test('sticks under the app header at md and up and publishes its height on the shell', () => {
    installMatchMedia(false);
    const { container } = render(
      <GridShell>
        <GridChrome>
          <p>Toolbar</p>
        </GridChrome>
      </GridShell>
    );

    const chrome = container.querySelector('[data-grid-chrome]');
    expect(chrome).toHaveAttribute('data-sticky', 'true');
    expect(chrome).toHaveStyle({ position: 'sticky', top: 'var(--AppHeader-height, 56px)' });
    const shell = container.querySelector('[data-grid-shell]');
    expect(shell.style.getPropertyValue('--GridChrome-height')).toMatch(/^\d+px$/);
    expect(document.documentElement.style.getPropertyValue('--GridChrome-height')).toBe('');
  });

  test('does not stick below 900px', () => {
    installMatchMedia(true);
    const { container } = render(
      <GridShell>
        <GridChrome>
          <p>Toolbar</p>
        </GridChrome>
      </GridShell>
    );

    const chrome = container.querySelector('[data-grid-chrome]');
    expect(chrome).toHaveAttribute('data-sticky', 'false');
    expect(chrome).toHaveStyle({ position: 'static' });
  });
});

describe('Grid toolbar', () => {
  test('exposes a labelled toolbar', () => {
    render(
      <GridToolbar label="Waitlist">
        <button type="button">Veterans</button>
      </GridToolbar>
    );

    const toolbar = screen.getByRole('toolbar', { name: 'Waitlist' });
    expect(toolbar).toContainElement(screen.getByRole('button', { name: 'Veterans' }));
  });
});

describe('Grid search field', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test('shows a labelled field, a clear control, and debounces the change', () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    renderWithTheme(
      <GridSearchField label="Search by last name" placeholder="Search by last name" value="" onChange={onChange} />
    );

    const field = screen.getByRole('textbox', { name: 'Search by last name' });
    fireEvent.change(field, { target: { value: 'Ada' } });
    expect(field).toHaveValue('Ada');
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(onChange).toHaveBeenCalledWith('Ada');

    const clear = screen.getByRole('button', { name: 'Clear search' });
    expect(responsiveToken(clear, 'min-height').xs).toBe('44px');
    expect(responsiveToken(clear, 'min-height').md).toBe('40px');
    fireEvent.click(clear);
    expect(onChange).toHaveBeenCalledWith('');
    expect(field).toHaveFocus();
    onChange.mockClear();
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  test('cancels a pending debounced commit when the value is cleared before the delay elapses', () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    const { rerender } = renderWithTheme(
      <GridSearchField label="Search" placeholder="Search" value="" onChange={onChange} />
    );

    const field = screen.getByRole('textbox', { name: 'Search' });
    fireEvent.change(field, { target: { value: 'Ada' } });
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(onChange).not.toHaveBeenCalled();

    rerender(<GridSearchField label="Search" placeholder="Search" value="" onChange={onChange} />);
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(onChange).not.toHaveBeenCalledWith('Ada');
  });

  test('commits pending debounced text immediately on blur', () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    renderWithTheme(
      <GridSearchField label="Search" placeholder="Search" value="" onChange={onChange} debounceMs={250} />
    );

    const field = screen.getByRole('textbox', { name: 'Search' });
    fireEvent.change(field, { target: { value: 'Ada' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(field);
    expect(onChange).toHaveBeenCalledWith('Ada');
    onChange.mockClear();
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  test('does not reset in-progress text from a stale value prop while focused', () => {
    const onChange = jest.fn();
    const { rerender } = renderWithTheme(
      <GridSearchField label="Search" placeholder="Search" value="" onChange={onChange} debounceMs={0} />
    );

    const field = screen.getByRole('textbox', { name: 'Search' });
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: 'smith' } });
    expect(field).toHaveValue('smith');

    rerender(
      <GridSearchField label="Search" placeholder="Search" value="smi" onChange={onChange} debounceMs={0} />
    );
    expect(field).toHaveValue('smith');
  });
});

describe('Grid result strip', () => {
  test('announces the count, removes a chip, and returns focus to search on Clear', async () => {
    const user = userEvent.setup();
    const onClear = jest.fn();
    const onRemove = jest.fn();

    function Harness() {
      const searchInputRef = React.useRef(null);
      return (
        <div>
          <label htmlFor="people-search">Search</label>
          <input id="people-search" ref={searchInputRef} />
          <GridResultStrip
            countLabel="Showing 1–100 veterans"
            chips={[{ id: 'status', label: 'Status: Active', onRemove }]}
            showClear
            onClear={onClear}
            searchInputRef={searchInputRef}
          />
        </div>
      );
    }

    render(<Harness />);

    expect(screen.getByRole('status')).toHaveTextContent('Showing 1–100 veterans');
    await user.click(screen.getByRole('button', { name: 'Remove Status: Active' }));
    expect(onRemove).toHaveBeenCalledTimes(1);

    const search = screen.getByRole('textbox', { name: 'Search' });
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(search).toHaveFocus();
  });
});

describe('Grid segmented toggle', () => {
  test('is 44px with 14px text below md and 40px from md up', () => {
    renderWithTheme(
      <GridSegmentedToggle
        label="Waitlist type"
        value="veterans"
        onChange={jest.fn()}
        options={[
          { value: 'veterans', label: 'Veterans' },
          { value: 'guardians', label: 'Guardians' },
        ]}
      />
    );

    const group = screen.getByRole('group', { name: 'Waitlist type' });
    const veterans = screen.getByRole('button', { name: 'Veterans' });
    expect(veterans).toHaveAttribute('aria-pressed', 'true');
    expect(responsiveToken(group, 'height')).toMatchObject({ xs: '44px', md: '40px' });
    expect(responsiveToken(veterans, 'font-size').xs).toBe('0.875rem');
    expect(cssIncludes(veterans, 'font-weight: 500')).toBe(true);
    expect(cssIncludes(veterans, 'font-weight: 600')).toBe(true);
    expect(cssIncludes(veterans, '#93c5fd')).toBe(true);
  });
});

describe('Grid filters button and toolbar select', () => {
  test('badge mode shows a count pill, active tint, and expanded controls wiring', () => {
    renderWithTheme(
      <GridFiltersButton
        badge
        badgeCount={2}
        open
        controlsId="roster-filters-surface"
        onClick={jest.fn()}
        accessibleName="Filters, 2 active"
      />
    );
    const filters = screen.getByRole('button', { name: 'Filters, 2 active' });
    expect(filters).toHaveAttribute('aria-expanded', 'true');
    expect(filters).toHaveAttribute('aria-controls', 'roster-filters-surface');
    expect(filters).toHaveTextContent('2');
  });

  test('match the 44px and 40px toolbar control size with 14px text', () => {
    renderWithTheme(
      <>
        <GridFiltersButton count={2} onClick={jest.fn()} />
        <GridToolbarSelect
          label="Status"
          value="Active"
          onChange={jest.fn()}
          options={[
            { value: 'Active', label: 'Active' },
            { value: 'All', label: 'All' },
          ]}
        />
      </>
    );

    const filters = screen.getByRole('button', { name: 'Filters' });
    expect(filters).toHaveTextContent('Filters (2)');
    expect(responsiveToken(filters, 'height')).toMatchObject({ xs: '44px', md: '40px' });
    expect(responsiveToken(filters, 'font-size').xs).toBe('0.875rem');

    const status = screen.getByRole('combobox', { name: 'Status' });
    const statusRoot = status.closest('.MuiInputBase-root');
    expect(responsiveToken(statusRoot, 'height')).toMatchObject({ xs: '44px', md: '40px' });
    expect(responsiveToken(statusRoot, 'font-size').xs).toBe('0.875rem');
    expect(responsiveToken(statusRoot, '--Input-fontSize').xs).toBe('0.875rem');
    expect(status).toHaveTextContent('Status: Active');
  });
});

describe('Grid filters sheet', () => {
  test('opens an anchored popover at md and up when anchorEl is set', () => {
    installMatchMedia(false);
    const anchor = document.createElement('button');
    document.body.appendChild(anchor);
  render(
      <GridFiltersSheet
        open
        anchorEl={anchor}
        onClose={jest.fn()}
        title="Filters"
        subtitle="1 active · applied as you choose"
        surfaceId="roster-filters-surface"
        secondaryActionLabel="Reset"
        onSecondaryAction={jest.fn()}
      >
        <p>Status</p>
      </GridFiltersSheet>
    );

    const surface = document.getElementById('roster-filters-surface');
    expect(surface).toHaveAttribute('role', 'dialog');
    expect(surface).toHaveAttribute('aria-labelledby');
    expect(surface).not.toHaveAttribute('aria-label');
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
  });

  test('opens a drawer bottom sheet below md when compactPresentation is sheet', () => {
    installMatchMedia(true);
    renderWithTheme(
      <GridFiltersSheet
        open
        onClose={jest.fn()}
        title="Filters"
        compactPresentation="sheet"
        primaryActionLabel="Show 3 pairs"
        secondaryActionLabel="Reset"
        onSecondaryAction={jest.fn()}
      >
        <p>Status</p>
      </GridFiltersSheet>
    );

    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show 3 pairs' })).toBeInTheDocument();
    const paper = document.querySelector('.MuiDrawer-paper');
    expect(paper).toHaveStyle({ maxHeight: '85vh' });
  });

  test('opens a dialog at md and up', () => {
    installMatchMedia(false);
    render(
      <GridFiltersSheet open onClose={jest.fn()} title="Filters">
        <label>
          Status
          <input />
        </label>
      </GridFiltersSheet>
    );

    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(dialog).toHaveAttribute('data-filters-presentation', 'dialog');
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  test('opens a bottom sheet below 900px with a 44px close control', () => {
    installMatchMedia(true);
    renderWithTheme(
      <GridFiltersSheet open onClose={jest.fn()} title="Filters">
        <p>Status</p>
      </GridFiltersSheet>
    );

    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(dialog).toHaveAttribute('data-filters-presentation', 'sheet');
    const close = screen.getByRole('button', { name: 'Close' });
    expect(responsiveToken(close, 'min-height').xs).toBe('44px');
    expect(responsiveToken(close, 'min-height').md).toBe('40px');
  });
});

describe('Grid card list', () => {
  test('renders results as a list', () => {
    render(
      <GridCardList label="Waitlist results">
        <article>Finley Demoson</article>
      </GridCardList>
    );

    const list = screen.getByRole('list', { name: 'Waitlist results' });
    expect(list.querySelectorAll('li')).toHaveLength(1);
    expect(list).toHaveTextContent('Finley Demoson');
  });
});

describe('Grid skeleton', () => {
  test('exposes a progressbar and no empty status', () => {
    render(<GridSkeleton label="Loading waitlist" />);
    expect(screen.getByRole('progressbar', { name: 'Loading waitlist' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('DataTable stickyTop', () => {
  const columns = [
    { name: 'Name', field: 'name' },
    { name: 'City', field: 'city' },
  ];
  const rows = [{ id: '1', name: 'Finley Demoson', city: 'Waukesha' }];

  test('pins the header to the page scroll at md and up without an inner scroller', () => {
    installMatchMedia(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    render(<DataTable columns={columns} rows={rows} stickyTop />);

    const header = screen.getByRole('columnheader', { name: 'Name' });
    expect(header).toHaveAttribute('data-sticky', 'true');
    expect(header).toHaveAttribute('data-sticky-top', expect.stringContaining('var(--AppHeader-height, 56px)'));
    expect(header).toHaveAttribute('data-sticky-top', expect.stringContaining('var(--GridChrome-height, 0px)'));
    const head = header.closest('thead');
    expect(head).toHaveAttribute('data-header-surface', 'opaque');
    expect(head.getAttribute('data-header-background') || '').not.toMatch(/transparent|color-mix|blur|42%/i);
    expect(Number(head.getAttribute('data-z-index'))).toBeLessThan(1000);
    expect(document.querySelector('[data-scroll-container="true"]')).toBeNull();
  });

  test('does not pin the header below 900px', () => {
    installMatchMedia(true);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    render(<DataTable columns={columns} rows={rows} stickyTop />);

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('data-sticky', 'false');
    expect(document.querySelector('[data-scroll-container="true"]')).toBeNull();
  });
});
