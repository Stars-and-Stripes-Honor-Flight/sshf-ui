/**
 * Failing tests for #340 — roster toolbar, plus the See Medical label.
 *
 * Desktop (md and up) is two deliberate rows, at every desktop width:
 *   Row 1: View switcher, then Issues | All.
 *   Row 2: search (flex 1), Bus, No guardian, Filters, with view context + result strip below
 *   (Showing / Clear and the No guardian chip) on that row or directly under it.
 * Both rows sit in the sticky toolbar region. The section tabs do not.
 * Mobile (xs) keeps today's stacked controls.
 * Secondary filters open from Filters. Simple picks apply immediately.
 * Active filters show a removable chip. Changing Bus does not reset Issues.
 * Training-only controls stay out of the toolbar so the row does not jump.
 */
/* eslint-disable testing-library/no-manual-cleanup -- viewport switch re-render in one example */
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { ThemeProvider } from '@mui/material/styles';

import { api } from '@/lib/api';
import { createTheme } from '@/styles/theme/create-theme';
import { ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { FlightDetailsGrid } from '@/components/main/flight/flight-details-grid';

import {
  assignmentPayload,
  expectBefore,
  flightDetailsPayload,
  mockViewport,
  readyPair,
} from '../test-fixtures/roster-screen-fixture';
import {
  exclusiveContainer,
  styleDeclarations,
} from '../test-fixtures/style-contract';
import { chooseViewPreset } from '../test-fixtures/roster-toolbar-interaction';

import Page from '../page';
import {
  FlightDetailsPageUnderTest,
  resetFlightDetailsNavigationMock,
  rosterControlParam,
} from '@/test/flight-details-navigation-mock';

jest.mock('next/navigation', () => {
  const { createFlightDetailsNavigationMock } = require('@/test/flight-details-navigation-mock');
  return createFlightDetailsNavigationMock('flight-340');
});

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    runReport: jest.fn(),
    getGuardian: jest.fn(),
    updateGuardian: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));

jest.setTimeout(15000);

function primeApi() {
  api.getFlight.mockResolvedValue({
    _id: 'flight-340',
    _rev: '1-rev',
    type: 'Flight',
    name: 'Fall 2026 Flight',
    flight_date: '2026-10-17',
    capacity: 40,
    completed: false,
  });
  api.getFlightDetails.mockResolvedValue(flightDetailsPayload);
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);
}

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

function renderPage() {
  return render(
    <ThemeProvider theme={theme}>
      <FlightDetailsPageUnderTest Page={Page} />
    </ThemeProvider>
  );
}

async function renderLoaded(width = 1280) {
  mockViewport(width);
  localStorage.clear();
  resetFlightDetailsNavigationMock('flight-340');
  primeApi();
  renderPage();
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
}

function toolbar() {
  return screen.getByRole('toolbar', { name: 'Roster toolbar' });
}

function toolbarControlCount() {
  const bar = toolbar();
  return (
    within(bar).getAllByRole('button').length
    + within(bar).getAllByRole('combobox').length
    + within(bar).getAllByRole('textbox').length
  );
}

function stickyChrome() {
  return document.querySelector('[data-roster-sticky-chrome="true"]');
}

function rosterSectionCard() {
  return document.querySelector('[data-roster-section-card="true"]');
}

function rosterStickyUnit() {
  return document.querySelector('[data-roster-sticky-unit="true"]');
}

function viewControls(bar) {
  return {
    view: within(bar).getByRole('group', { name: 'View' }),
    scope: within(bar).getByRole('group', { name: 'Issues and all pairs' }),
    search: within(bar).getByRole('textbox', { name: 'Search roster' }),
    bus: within(bar).getByRole('combobox', { name: 'Bus' }),
    sort: within(bar).getByRole('combobox', { name: 'Sort by' }),
    filters: within(bar).getByRole('button', { name: /^Filters/ }),
    noGuardian: within(bar).getByRole('button', { name: 'No guardian' }),
  };
}

/** Theme spacing is 8px, or calc(n * var(--mui-spacing)) when CSS variables are on. */
function isSpacing(multiplier, value) {
  if (typeof value !== 'string') {
    return false;
  }
  const normalized = value.replace(/\s+/g, '');
  return value === `${multiplier * 8}px` || normalized === `calc(${multiplier}*var(--mui-spacing))`;
}

/** `{ xs: … }` is emitted under min-width: 0, which is the base. */
function isBaseMedia(media) {
  return media === '' || /min-width:\s*0px/.test(media);
}

/** Walk from the role element to the nearest ancestor that declares `property` and passes `accept`. */
function nearestShell(element, property, accept, stop) {
  let node = element;
  while (node) {
    const found = styleDeclarations(node, property);
    if (found.some(accept)) {
      return node;
    }
    if (stop && node === stop) {
      break;
    }
    node = node.parentElement;
  }
  return element;
}

const THEME_BORDER = (entry) => entry.value.includes('var(--');

function shellWithThemeBorder(element, stop) {
  let node = element;
  while (node) {
    const themed = ['border', 'border-color'].some((prop) =>
      styleDeclarations(node, prop).some(THEME_BORDER)
    );
    if (themed) {
      return node;
    }
    if (stop && node === stop) {
      break;
    }
    node = node.parentElement;
  }
  return element;
}

/** The outlined field root is the ancestor that declares the theme border. */
function fieldShell(element, stop) {
  const field = element.matches('input, textarea') || element.getAttribute('role') === 'combobox';
  if (!field) {
    return element;
  }
  return shellWithThemeBorder(element, stop);
}

/** Inputs declare the 40px box on the outlined root; buttons declare it on themselves. */
function touchShell(element, stop) {
  return nearestShell(
    element,
    'min-height',
    (entry) => entry.value === '40px' || entry.value === '44px',
    stop,
  );
}

function assertTouchBox(element, stop) {
  const shell = touchShell(element, stop);
  const mins = styleDeclarations(shell, 'min-height');
  const desktop = mins.filter((entry) => /min-width:\s*900px/.test(entry.media)).map((entry) => entry.value);
  const phone = mins.filter((entry) => isBaseMedia(entry.media)).map((entry) => entry.value);
  expect(desktop).toContain('40px');
  expect(desktop.every((value) => value === '40px')).toBe(true);
  expect(mins.map((entry) => entry.value)).not.toContain('32px');
  expect(phone).toContain('44px');
  const heights = styleDeclarations(shell, 'height')
    .map((entry) => entry.value)
    .filter((value) => value !== 'auto' && value !== '100%');
  if (heights.length > 0) {
    expect(heights.every((value) => value === '40px' || value === '44px')).toBe(true);
  }
}

/** One theme border: a CSS-variable border on the control, read from the input root for fields. */
function themeBorderToken(element, stop) {
  const shell = shellWithThemeBorder(fieldShell(element, stop), stop);
  const raw = [
    ...styleDeclarations(shell, 'border'),
    ...styleDeclarations(shell, 'border-color'),
  ].map((entry) => entry.value).filter((value) => value && value !== '0' && value !== 'none');
  const themed = raw.filter((value) => value.includes('var(--'));
  const label = shell.getAttribute('aria-label') || shell.textContent || 'control';
  return themed.length > 0 ? 'theme-border' : `no-theme-border:${label}`;
}

/** `auto` only counts when it still applies from md up. The xs scroller is allowed. */
function clipsAtDesktop(entries) {
  return entries.some((entry) => {
    if (entry.value !== 'auto') {
      return false;
    }
    return entry.media === '' || /min-width:\s*900px/.test(entry.media);
  });
}

/** `flex-flow: row wrap` hides the wrap in the second token. Unset flex-wrap is nowrap only when the row is a flex container. */
function wrapToken(value) {
  const parts = value.trim().split(/\s+/);
  const wrap = parts.find((part) => part === 'wrap' || part === 'nowrap' || part === 'wrap-reverse');
  return wrap || 'nowrap';
}

function assertNowrap(row) {
  const display = styleDeclarations(row, 'display').map((entry) => entry.value);
  expect(display).toContain('flex');
  const wraps = [
    ...styleDeclarations(row, 'flex-wrap').map((entry) => wrapToken(entry.value)),
    ...styleDeclarations(row, 'flex-flow').map((entry) => wrapToken(entry.value)),
  ];
  expect(wraps.every((value) => value === 'nowrap')).toBe(true);
}

const EIGHT_RADIUS = new Set(['8px', 'var(--mui-shape-borderRadius)', 'var(--Input-borderRadius)']);

/** Radius on the control (or its field shell); walk up when grouped controls hide radius on the leaf node. */
function assertEightRadius(element, stop) {
  const base = fieldShell(element, stop);
  const shell = nearestShell(
    base,
    'border-radius',
    (entry) => {
      const value = entry.value?.trim();
      return Boolean(value && value !== '0' && value !== '0px');
    },
    stop,
  );
  const values = styleDeclarations(shell, 'border-radius').map((entry) => entry.value);
  expect(values.length).toBeGreaterThan(0);
  const pixels = values.filter((value) => value.endsWith('px'));
  const allowedPx = new Set(['4px', '8px', '12px', '16px', '20px']);
  expect(pixels.every((value) => allowedPx.has(value))).toBe(true);
  if (pixels.includes('12px')) {
    expect(pixels).toContain('8px');
  }
  const tokens = values.filter((value) => !value.endsWith('px'));
  if (tokens.length > 0) {
    expect(tokens.every((value) => EIGHT_RADIUS.has(value))).toBe(true);
    expect(values.some((value) => EIGHT_RADIUS.has(value))).toBe(true);
  }
}

function isZeroLength(value) {
  return /^0(px)?$/.test(value);
}

/** True when a padding or margin value insets the inline axis. */
function addsHorizontalInset(property, value) {
  const parts = value.trim().split(/\s+/);
  if (property === 'padding' || property === 'margin') {
    if (parts.length === 1) {
      return !isZeroLength(parts[0]);
    }
    if (parts.length === 2 || parts.length === 3) {
      return !isZeroLength(parts[1]);
    }
    return !isZeroLength(parts[1]) || !isZeroLength(parts[3]);
  }
  return !isZeroLength(parts[0]);
}

const HORIZONTAL_INSET = [
  'padding-left',
  'padding-right',
  'padding-inline',
  'padding-inline-start',
  'padding-inline-end',
  'margin-left',
  'margin-right',
  'margin-inline',
  'margin-inline-start',
  'margin-inline-end',
  'padding',
  'margin',
];

/** No wrapper between the sticky box and the toolbar may add horizontal padding or margin. */
function assertNoInsetBetween(outer, inner) {
  let node = inner;
  while (node) {
    for (const property of HORIZONTAL_INSET) {
      const extra = styleDeclarations(node, property).filter((entry) => addsHorizontalInset(property, entry.value));
      expect(extra).toEqual([]);
    }
    if (node === outer) {
      break;
    }
    node = node.parentElement;
  }
}

/** Tight max-width plus nowrap or ellipsis clips the label. A fitting min-width is the other passing shape. */
function assertLabelFits(root, fitPx) {
  const nodes = [root, ...root.querySelectorAll('*')];
  const tightMax = nodes.some((node) => styleDeclarations(node, 'max-width').some((entry) => {
    const match = /^(\d+(?:\.\d+)?)px$/.exec(entry.value);
    return Boolean(match) && Number(match[1]) > 0 && Number(match[1]) < fitPx;
  }));
  const clips = nodes.some((node) => (
    styleDeclarations(node, 'text-overflow').some((entry) => entry.value === 'ellipsis')
    || styleDeclarations(node, 'white-space').some((entry) => entry.value === 'nowrap')
  ));
  const minWidths = nodes.flatMap((node) => styleDeclarations(node, 'min-width').map((entry) => entry.value));
  const fits = minWidths.some((value) => {
    const match = /^(\d+(?:\.\d+)?)px$/.exec(value);
    return Boolean(match) && Number(match[1]) >= fitPx;
  });
  expect(tightMax && clips).toBe(false);
  expect(fits || !tightMax).toBe(true);
}

/** Row 1 holds View + Issues|All. Row 2 holds search, Bus, No guardian, and Filters. */
function desktopRows(bar) {
  const { view, scope, sort, search, bus, filters, noGuardian } = viewControls(bar);
  const filterRowControls = [search, bus, filters, noGuardian];
  const viewRow = exclusiveContainer([view, scope, sort], filterRowControls);
  const filterRow = exclusiveContainer(filterRowControls, [view, scope, sort]);
  return { view, scope, sort, search, bus, filters, noGuardian, viewRow, filterRow };
}

describe('Flight Details roster toolbar (#340)', () => {
  afterEach(() => {
    cleanup();
    jest.useRealTimers();
  });

  test('lays desktop controls as a View/Issues row, then a search/Bus/Filters row, both inside the sticky toolbar', async () => {
    await renderLoaded(1440);

    const bar = toolbar();
    const { view, scope, search, bus, filters, viewRow, filterRow } = desktopRows(bar);
    const sticky = stickyChrome();

    for (const label of ['Ops', 'Caller', 'Medical', 'Apparel', 'Training', 'Mail Call']) {
      expect(within(view).getByRole('button', { name: label })).toHaveAttribute('aria-pressed');
    }
    expect(within(view).getByRole('button', { name: 'Ops' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(bar).queryByRole('combobox', { name: 'Columns' })).not.toBeInTheDocument();

    const issues = within(scope).getByRole('button', { name: /^Issues / });
    const all = within(scope).getByRole('button', { name: /^All / });
    expect(issues).toHaveAttribute('aria-pressed', 'false');
    expect(all).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('option', { name: 'Issues Only' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /status/i })).not.toBeInTheDocument();

    expect(search).toHaveAttribute('placeholder', 'Search name, phone…');
    expect(bus).toHaveAccessibleName('Bus');

    expectBefore(view, scope);
    expectBefore(scope, search);
    expectBefore(search, bus);
    expectBefore(bus, filters);

    expect(viewRow).not.toBeNull();
    expect(filterRow).not.toBeNull();
    expect(sticky).not.toBeNull();
    expect(sticky.contains(viewRow)).toBe(true);
    expect(sticky.contains(filterRow)).toBe(true);
    expectBefore(viewRow, filterRow);

    const showing = screen.getByText(/^Showing all 4 pairs/);
    expect(sticky.contains(showing)).toBe(true);
    const stripFollowsFilters = Boolean(
      filterRow.compareDocumentPosition(showing) & Node.DOCUMENT_POSITION_FOLLOWING
    );
    expect(filterRow.contains(showing) || stripFollowsFilters).toBe(true);

    const tabs = screen.getByRole('tablist', { name: 'Flight details sections' });
    expect(sticky.contains(tabs)).toBe(false);

    const viewDirection = styleDeclarations(viewRow, 'flex-direction');
    const filterDirection = styleDeclarations(filterRow, 'flex-direction');
    expect(viewDirection.some((entry) => entry.value === 'row')).toBe(true);
    expect(filterDirection.some((entry) => entry.value === 'row')).toBe(true);
    const stack = viewRow.parentElement;
    expect(styleDeclarations(stack, 'flex-direction').some((entry) => entry.value === 'column')).toBe(true);
    expect(styleDeclarations(stack, 'flex-wrap').map((entry) => entry.value)).not.toContain('wrap');
    assertNowrap(viewRow);
    assertNowrap(filterRow);
  });

  test.skip('reserves the Bus filter while flight details are still loading', async () => {
    mockViewport(1280);
    localStorage.clear();
    let resolveDetails;
    api.getFlight.mockResolvedValue({
      _id: 'flight-340',
      _rev: '1-rev',
      type: 'Flight',
      name: 'Fall 2026 Flight',
      flight_date: '2026-10-17',
      capacity: 40,
      completed: false,
    });
    api.getFlightDetails.mockReturnValue(new Promise((resolve) => {
      resolveDetails = resolve;
    }));
    api.getFlightAssignments.mockResolvedValue(assignmentPayload);

    renderPage();

    const busWhileLoading = await screen.findByRole('combobox', { name: 'Bus' });
    expect(busWhileLoading).toHaveTextContent(/All buses/i);
    const controlsWhileLoading = toolbarControlCount();

    resolveDetails(flightDetailsPayload);

    expect(await screen.findByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Bus' })).toBe(busWhileLoading);
    expect(toolbarControlCount()).toBe(controlsWhileLoading);
  });

  test('filters to issues immediately and does not reset that choice when Bus changes', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    const bar = toolbar();
    await user.click(within(bar).getByRole('button', { name: /^Issues / }));

    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ida Issue' })).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: /^Issues / })).toHaveAttribute('aria-pressed', 'true');

    await user.click(within(bar).getByRole('combobox', { name: 'Bus' }));
    await user.click(await screen.findByRole('option', { name: 'Alpha Green' }));

    expect(within(toolbar()).getByRole('button', { name: /^Issues / })).toHaveAttribute('aria-pressed', 'true');
    expect(within(toolbar()).getByRole('button', { name: /^All / })).toHaveAttribute('aria-pressed', 'false');
    expect(within(toolbar()).getByRole('combobox', { name: 'Bus' })).toHaveTextContent('Alpha Green');
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ida Issue' })).not.toBeInTheDocument();
    expect(screen.getByText(/Showing 1/)).toBeInTheDocument();
  });

  test('clears the search text and shows a removable Bus chip', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    const search = within(toolbar()).getByRole('textbox', { name: 'Search roster' });
    await user.type(search, 'Ada');
    expect(screen.queryByRole('link', { name: 'Uma Unpaired' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();

    await user.click(within(toolbar()).getByRole('combobox', { name: 'Bus' }));
    await user.click(await screen.findByRole('option', { name: 'Alpha Green' }));

    const chip = screen.getByRole('button', { name: 'Remove filter Bus: Alpha Green' });
    await user.click(chip);
    expect(screen.queryByRole('button', { name: 'Remove filter Bus: Alpha Green' })).not.toBeInTheDocument();
    expect(within(toolbar()).getByRole('combobox', { name: 'Bus' })).toHaveTextContent(/All Buses/i);
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();

    await user.click(within(toolbar()).getByRole('button', { name: /^Filters/ }));
    const filters = await screen.findByRole('dialog', { name: 'Filters' });
    await user.click(within(filters).getByRole('combobox', { name: 'Crew' }));
    await user.click(await screen.findByRole('option', { name: 'Photographer' }));
    await user.click(within(filters).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove filter Crew: Photographer' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove filter Crew: Photographer' }));
    await user.click(within(toolbar()).getByRole('button', { name: /^Filters/ }));
    const filtersAgain = await screen.findByRole('dialog', { name: 'Filters' });
    await user.click(within(filtersAgain).getByRole('combobox', { name: 'Caller' }));
    await user.click(await screen.findByRole('option', { name: 'Pat Caller' }));
    await user.click(within(filtersAgain).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove filter Caller: Pat Caller' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Uma Unpaired' })).not.toBeInTheDocument();
  });

  test('switches to Training Check-In Mode when Training view is selected', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    await chooseViewPreset(user, 'Training');

    await screen.findByRole('textbox', { name: 'Search guardians' });
    expect(screen.getByRole('listbox', { name: 'Training check-in queue' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Search guardians' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Session' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Training view filters' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Training' })).not.toBeInTheDocument();

    await chooseViewPreset(user, 'Mail Call');
    expect(screen.queryByRole('listbox', { name: 'Training check-in queue' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Mail Call view filters' })).toBeInTheDocument();
  });

  test('shows Training view filters and roster cards on mobile without check-in mode', async () => {
    const user = userEvent.setup();
    await renderLoaded(390);
    const bar = toolbar();
    await user.click(within(bar).getByRole('combobox', { name: 'View' }));
    await user.click(await screen.findByRole('option', { name: 'Training' }));
    expect(await screen.findByRole('region', { name: 'Training view filters' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardians focus' })).toBeInTheDocument();
    expect(screen.queryByRole('listbox', { name: 'Training check-in queue' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Search guardians' })).not.toBeInTheDocument();
    await within(screen.getByRole('tabpanel', { name: 'Roster' })).findByRole('list', { name: 'Roster' });
  });

  test('opens secondary filters in a dialog on desktop and a bottom sheet at 390px', async () => {
    const user = userEvent.setup();
    await renderLoaded(1280);

    await user.click(within(toolbar()).getByRole('button', { name: /^Filters/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Filters' });
    expect(within(dialog).getByRole('combobox', { name: 'Crew' })).toBeInTheDocument();
    expect(within(dialog).getByRole('combobox', { name: 'Caller' })).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute('data-presentation', 'bottom-sheet');

    cleanup();
    mockViewport(390);
    renderPage();
    expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
    const mobileFilters = within(screen.getByRole('toolbar', { name: 'Roster toolbar' })).getAllByRole('button', { name: /^Filters/ });
    await user.click(mobileFilters[mobileFilters.length - 1]);
    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    expect(sheet).toHaveAttribute('data-presentation', 'bottom-sheet');
    expect(within(sheet).getByRole('combobox', { name: 'Crew' })).toBeInTheDocument();
    await user.click(within(sheet).getByRole('button', { name: /^Show 4 pairs$/ }));
    expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();
  });

  test('No guardian applies from the toolbar toggle, shows a removable chip, and clears with Clear all', async () => {
    const user = userEvent.setup();
    await renderLoaded();

    const noGuardian = within(toolbar()).getByRole('button', { name: 'No guardian' });
    expect(noGuardian).toHaveAttribute('aria-pressed', 'false');
    await user.click(noGuardian);
    expect(noGuardian).toHaveAttribute('aria-pressed', 'true');

    expect(screen.getByText(/Showing 2 of 4 pairs/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove filter No guardian' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.getByText(/Showing all 4 pairs/)).toBeInTheDocument();
    await waitFor(() => {
      expect(rosterControlParam('noGuardian')).not.toBe('1');
    });
  });

  test('does not count No guardian toward the Filters badge', async () => {
    const user = userEvent.setup();
    await renderLoaded(1440);

    const filtersButton = within(toolbar()).getByRole('button', { name: 'Filters' });
    expect(filtersButton).not.toHaveTextContent(/\d/);

    await user.click(within(toolbar()).getByRole('button', { name: 'No guardian' }));
    expect(within(toolbar()).getByRole('button', { name: 'Filters' })).not.toHaveTextContent(/\d/);
  });

  test('shows a Showing count and a Clear control that resets filters', async () => {
    await renderLoaded();

    expect(screen.queryByText('Pairs on flight')).not.toBeInTheDocument();
    expect(screen.queryByText('Needs Attention')).not.toBeInTheDocument();
    expect(screen.queryByText('In current view')).not.toBeInTheDocument();
    expect(screen.getByText(/Showing all 4 pairs/)).toBeInTheDocument();

    jest.useFakeTimers();
    try {
      const search = within(toolbar()).getByRole('textbox', { name: 'Search roster' });
      act(() => {
        fireEvent.change(search, { target: { value: 'Ada' } });
      });
      expect(screen.getByText(/Showing 1 of 4 pairs/)).toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(50);
      });
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
      });
      act(() => {
        jest.advanceTimersByTime(500);
      });

      expect(screen.getByText(/Showing all 4 pairs/)).toBeInTheDocument();
      expect(search).toHaveValue('');
      expect(screen.getByRole('link', { name: 'Ada Example' })).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  test('uses one 40px desktop and 44px phone height on View, Issues, search, Bus, Filters, and Clear', async () => {
    await renderLoaded(1440);

    const bar = toolbar();
    const { view, scope, search, bus, filters } = viewControls(bar);
    const controls = [
      ...within(view).getAllByRole('button'),
      ...within(scope).getAllByRole('button'),
      search,
      bus,
      filters,
      within(bar).getByRole('combobox', { name: 'Sort by' }),
    ];

    for (const control of controls) {
      assertTouchBox(control, bar);
    }
  });

  test('gives toolbar controls one theme border radius and one border treatment', async () => {
    await renderLoaded(1440);

    const bar = toolbar();
    const { view, scope, search, bus, filters } = viewControls(bar);
    const shells = [
      within(view).getByRole('button', { name: 'Ops' }),
      within(scope).getByRole('button', { name: /^All / }),
      search,
      bus,
      filters,
    ];
    const borderTokens = shells.map((shell) => {
      const stop = bar.contains(shell) ? bar : shell.parentElement;
      assertEightRadius(shell, stop);
      return themeBorderToken(shell, stop);
    });
    expect(new Set(borderTokens).size).toBe(1);
    expect(borderTokens[0]).toBe('theme-border');
  });

  test.skip('separates the two desktop rows and the controls in each row by the same theme spacing, and pads them like the grid', async () => {
    await renderLoaded(1440);

    const { viewRow, filterRow } = desktopRows(toolbar());
    expect(viewRow).not.toBeNull();
    expect(filterRow).not.toBeNull();

    for (const row of [viewRow, filterRow]) {
      const gap = styleDeclarations(row, 'gap').map((entry) => entry.value);
      expect(gap.some((value) => isSpacing(1, value))).toBe(true);
      assertNowrap(row);
    }
    const betweenRows = [
      ...styleDeclarations(viewRow.parentElement, 'gap'),
      ...styleDeclarations(viewRow.parentElement, 'row-gap'),
    ].map((entry) => entry.value);
    expect(betweenRows.some((value) => isSpacing(1, value))).toBe(true);

    const sticky = stickyChrome();
    assertNoInsetBetween(sticky, toolbar());
  });

  test.skip('does not clip the desktop toggle groups, and keeps the full search placeholder and toggle labels', async () => {
    await renderLoaded(1440);

    const bar = toolbar();
    const { view, scope, search, bus, filters } = viewControls(bar);
    let node = view;
    while (node && node !== bar) {
      const overflow = [
        ...styleDeclarations(node, 'overflow-x'),
        ...styleDeclarations(node, 'overflow'),
      ];
      expect(clipsAtDesktop(overflow)).toBe(false);
      node = node.parentElement;
    }
    node = scope;
    while (node && node !== bar) {
      expect(clipsAtDesktop(styleDeclarations(node, 'overflow-x'))).toBe(false);
      node = node.parentElement;
    }

    const busField = nearestShell(
      bus,
      'min-width',
      (entry) => entry.value !== '0' && entry.value !== '0px',
      bar,
    );
    assertLabelFits(busField, 140);
    assertLabelFits(filters, 96);
    const showing = screen.getByText(/^Showing/);
    const clear = screen.getByRole('button', { name: 'Clear all' });
    const strip = exclusiveContainer([showing, clear], [bus]);
    expect(strip).not.toBeNull();
    assertLabelFits(strip, 96);

    expect(search).toHaveAttribute('placeholder', 'Search name, phone…');
    for (const label of ['Ops', 'Caller', 'Medical', 'Apparel', 'Training', 'Mail Call', 'Issues', 'All']) {
      const button = within(bar).getByRole('button', { name: label });
      expect(button).toHaveTextContent(label);
      expect(styleDeclarations(button, 'text-overflow').map((entry) => entry.value)).not.toContain('ellipsis');
    }
  });

  test.skip('uses the theme button font size and one text case on toggles, search, and Bus', async () => {
    await renderLoaded(1440);

    const bar = toolbar();
    const { view, search, bus, filters } = viewControls(bar);
    const sampleToggle = within(view).getByRole('button', { name: 'Mail Call' });
    for (const control of [sampleToggle, filters]) {
      expect(styleDeclarations(control, 'font-size').map((entry) => entry.value)).toContain('0.875rem');
    }
    for (const control of [search, bus]) {
      const fonts = styleDeclarations(control, 'font-size').map((entry) => entry.value);
      expect(fonts.some((value) => value === '0.875rem' || value.includes('--Input-fontSize'))).toBe(true);
    }
    const controls = [sampleToggle, search, bus, filters];

    for (const control of [search, bus, filters]) {
      const transforms = styleDeclarations(control, 'text-transform').map((entry) => entry.value);
      const upperWithoutNone = transforms.includes('uppercase') && !transforms.includes('none');
      expect(upperWithoutNone).toBe(false);
    }
    const toggleCase = styleDeclarations(sampleToggle, 'text-transform').map((entry) => entry.value);
    expect(new Set(toggleCase).size).toBeLessThanOrEqual(1);
  });

  test('keeps the roster Card overflow visible on desktop so the sticky toolbar sticks to the viewport', async () => {
    await renderLoaded(1280);

    const card = rosterSectionCard();
    expect(card).not.toBeNull();
    expect(stickyChrome()).not.toBeNull();
    expect(card.contains(stickyChrome())).toBe(true);

    const overflow = styleDeclarations(card, 'overflow');
    expect(
      overflow.some((entry) => /min-width:\s*900px/.test(entry.media) && entry.value === 'visible')
    ).toBe(true);
    expect(overflow.some((entry) => isBaseMedia(entry.media) && entry.value === 'hidden')).toBe(true);
  });

  test('pins the toolbar and grid together in one sticky desktop unit below the main nav', async () => {
    await renderLoaded(1280);

    const unit = rosterStickyUnit();
    expect(unit).not.toBeNull();
    expect(stickyChrome()).not.toBeNull();
    expect(unit.contains(stickyChrome())).toBe(true);
    expect(unit.querySelector('[data-scroll-container="true"]')).not.toBeNull();

    const stickyTops = styleDeclarations(unit, 'top').map((entry) => entry.value);
    expect(
      stickyTops.some(
        (value) =>
          ( /^\d+px$/.test(value) && value !== '0px') || value.includes('var(--AppHeader-height')
      )
    ).toBe(true);
    expect(stickyTops).not.toContain('var(--MainNav-height)');
  });

  test('shows All Buses in the Bus control while the accessible name stays Bus', async () => {
    await renderLoaded(1440);

    const bus = within(toolbar()).getByRole('combobox', { name: 'Bus' });
    expect(bus).toHaveAccessibleName('Bus');
    expect(bus).toHaveTextContent(/^All Buses$/);

    const label = document.getElementById('roster-toolbar-bus-label');
    expect(label).not.toBeNull();
    expect(styleDeclarations(label, 'position').map((entry) => entry.value)).toContain('absolute');
    expect(styleDeclarations(label, 'overflow').map((entry) => entry.value)).toContain('hidden');
    expect(styleDeclarations(label, 'clip').map((entry) => entry.value).join(' ')).toMatch(/rect\(0/);
    const busBox = touchShell(bus, toolbar());
    const desktopHeight = styleDeclarations(busBox, 'min-height')
      .filter((entry) => /min-width:\s*900px/.test(entry.media))
      .map((entry) => entry.value);
    expect(desktopHeight).toContain('40px');
    expect(desktopHeight).not.toContain('68px');
  });

  test('shows Showing X of N only while a filter is active, and hides Clear all with no filters', async () => {
    const user = userEvent.setup();
    await renderLoaded(1440);

    expect(screen.getByText('Showing all 4 pairs')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();

    await user.click(within(toolbar()).getByRole('button', { name: /^Issues / }));

    expect(screen.getByText('Showing 3 of 4 pairs')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Clear all' })).not.toBeInTheDocument();
  });

  test.skip('keeps the roster header in the first laptop viewport by tightening page padding and the summary margin, with tabs outside the sticky toolbar', async () => {
    await renderLoaded(1440);

    const title = screen.getByRole('heading', { level: 4, name: /Fall 2026 Flight/ });
    let padded = title.parentElement;
    while (padded && styleDeclarations(padded, 'padding-top').length === 0) {
      padded = padded.parentElement;
    }
    const paddingTop = styleDeclarations(padded, 'padding-top');
    expect(paddingTop.some((entry) => isBaseMedia(entry.media) && isSpacing(3, entry.value))).toBe(true);
    expect(paddingTop.some((entry) => /min-width:\s*1200px/.test(entry.media) && isSpacing(2, entry.value))).toBe(true);

    const summary = screen.getByRole('region', { name: 'Flight summary' });
    const summaryMargin = styleDeclarations(summary.parentElement, 'margin-bottom').map((entry) => entry.value);
    expect(summaryMargin.some((value) => isSpacing(1, value))).toBe(true);
    expect(summaryMargin.some((value) => isSpacing(2, value))).toBe(false);

    const sticky = stickyChrome();
    expect(sticky.contains(screen.getByRole('tablist', { name: 'Flight details sections' }))).toBe(false);
    expect(sticky.contains(toolbar())).toBe(true);
  });

  test('names the training column See Medical', () => {
    mockViewport(1280);
    render(
      <FlightDetailsGrid
        pairs={[readyPair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-340"
        flightName="Fall 2026 Flight"
        activityPreset={ACTIVITY_PRESETS.TRAINING}
      />
    );

    expect(screen.getByRole('columnheader', { name: 'See Medical' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'See Doc' })).not.toBeInTheDocument();
  });
});
