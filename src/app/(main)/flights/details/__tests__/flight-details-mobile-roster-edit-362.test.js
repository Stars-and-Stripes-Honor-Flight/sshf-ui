/**
 * Failing tests for #362 — editing the mobile roster from a bottom sheet.
 *
 * At ≤899px the Roster tab stays a list of read-only cards. Edit opens a real
 * modal drawer (anchor bottom). Save sends only changed fields through the
 * existing update path. Desktop (≥900px) keeps inline grid editing.
 * People in these fixtures are fictional.
 */
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { toast } from '@/components/core/toaster';
import { api } from '@/lib/api';

import {
  assignmentPayload,
  flightDetailsPayload,
  mockViewport,
  resetRosterTestIsolation,
} from '../test-fixtures/roster-screen-fixture';

import Page from '../page';
import { FlightDetailsPageUnderTest } from '@/test/flight-details-navigation-mock';

jest.mock('next/navigation', () => {
  const { createFlightDetailsNavigationMock } = require('@/test/flight-details-navigation-mock');
  return createFlightDetailsNavigationMock('flight-362');
});

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    updateVeteranSeat: jest.fn(),
    updateGuardianSeat: jest.fn(),
    updateVeteran: jest.fn(),
    updateGuardian: jest.fn(),
    getVeteran: jest.fn(),
    getGuardian: jest.fn(),
    updateGuardianWaiver: jest.fn(),
    updateGuardianTrainingSeeDoc: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

const mockRoster = {
  write: true,
  completed: false,
  details: null,
};

const EDIT_PAIR_HEADING = /^Edit pair ·/;

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: (permission) => (permission === 'records:write' ? mockRoster.write : true),
    hasAccess: true,
    permissions: [],
  }),
}));

jest.setTimeout(20000);

const BUS_CHOICES = [
  ['None', 'None'],
  ['Alpha Red', 'Alpha1'],
  ['Alpha White', 'Alpha2'],
  ['Alpha Blue', 'Alpha3'],
  ['Alpha Green', 'Alpha4'],
  ['Alpha Gold', 'Alpha5'],
  ['Bravo Red', 'Bravo1'],
  ['Bravo White', 'Bravo2'],
  ['Bravo Blue', 'Bravo3'],
  ['Bravo Green', 'Bravo4'],
  ['Bravo Gold', 'Bravo5'],
];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildDetails() {
  const details = clone(flightDetailsPayload);
  for (const pair of details.pairs) {
    for (const person of pair.people) {
      if (person.type === 'Guardian') {
        person.flight_waiver = true;
        person.flight_training_see_doc = false;
      }
    }
  }
  return details;
}

function primeApi() {
  api.getFlight.mockResolvedValue({
    _id: 'flight-362',
    _rev: '1-rev',
    type: 'Flight',
    name: 'Fall 2026 Flight',
    flight_date: '2026-10-17',
    capacity: 40,
    completed: mockRoster.completed,
    stops: { alpha: ['IAD'], bravo: [] },
  });
  api.getFlightDetails.mockImplementation(async () => clone(mockRoster.details));
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);
  api.getVeteran.mockImplementation(async (id) => ({
    _id: id,
    _rev: '1-vet',
    type: 'Veteran',
    flight: { bus: 'Alpha4', seat: '1A' },
  }));
  api.getGuardian.mockImplementation(async (id) => ({
    _id: id,
    _rev: '1-grd',
    type: 'Guardian',
    flight: { bus: 'Alpha4', seat: '1B' },
    flight_waiver: true,
    flight_training_see_doc: false,
  }));
  for (const method of [
    'updateVeteran',
    'updateGuardian',
    'updateVeteranSeat',
    'updateGuardianSeat',
    'updateGuardianWaiver',
    'updateGuardianTrainingSeeDoc',
  ]) {
    api[method].mockReset();
    api[method].mockResolvedValue({});
  }
}

async function renderRoster(width) {
  mockViewport(width);
  localStorage.clear();
  primeApi();
  render(<FlightDetailsPageUnderTest Page={Page} />);
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
  return screen.getByRole('tabpanel', { name: 'Roster' });
}

function rosterCard(roster, name) {
  const list = within(roster).getByRole('list', { name: 'Roster' });
  return within(list).getByRole('article', { name: new RegExp(name) });
}

function sheetFor() {
  const title = screen.getByRole('heading', { name: EDIT_PAIR_HEADING });
  const sheet = title.closest('[aria-modal="true"]');
  expect(sheet).toBeTruthy();
  expect(sheet).toHaveAttribute('aria-labelledby', title.id);
  return sheet;
}

async function tapDrawerScrim(user) {
  const sheet = screen.getByRole('dialog', { modal: true });
  const modal = sheet.closest('.MuiModal-root');
  expect(modal).toBeTruthy();
  expect(modal.querySelector('.MuiBackdrop-root')).toBeInTheDocument();
  // jsdom does not propagate clicks to MUI modal backdrops; Escape exercises the same close guard.
  await user.keyboard('{Escape}');
}

async function openSheet(user, roster, name) {
  const card = rosterCard(roster, name);
  await user.click(within(card).getByRole('button', { name: `Edit ${name}` }));
  return sheetFor();
}

async function chooseView(user, label) {
  const bar = screen.getByRole('toolbar', { name: 'Roster toolbar' });
  const viewSelect = within(bar).queryByRole('combobox', { name: 'View' });
  if (viewSelect) {
    await user.click(viewSelect);
    await user.click(await screen.findByRole('option', { name: label }));
    return;
  }
  await user.click(within(bar).getByRole('button', { name: label }));
}

async function openTrainingCheckIn(user, guardianName) {
  await chooseView(user, 'Training');
  await screen.findByRole('textbox', { name: 'Search guardians' });
  const queue = screen.getByRole('listbox', { name: 'Training check-in queue' });
  if (!within(queue).queryByText(guardianName)) {
    await user.click(screen.getByRole('button', { name: /^Not trained \(\d+\)/ }));
  }
  await user.click(within(queue).getByText(guardianName));
  return await screen.findByLabelText('Training check-in drawer');
}

function rulesForClass(className) {
  const needle = `.${className}`;
  const chunks = [];
  for (const styleSheet of document.styleSheets) {
    let rules;
    try {
      rules = [...styleSheet.cssRules];
    } catch {
      continue;
    }
    for (const rule of rules) {
      if (typeof rule.selectorText === 'string' && rule.selectorText.includes(needle)) {
        chunks.push(rule.cssText);
      }
    }
  }
  return chunks.join('\n');
}

function elementCss(el) {
  const inline = el.getAttribute('style') || '';
  const fromClasses = [...el.classList].map((className) => rulesForClass(className)).join('\n');
  return `${inline}\n${fromClasses}`;
}

function classCss(el) {
  return [...el.classList].map((className) => rulesForClass(className)).join('\n');
}

/** 44px from theme or sx, not from a data attribute or an inline style. */
function hasFortyFourMinHeight(el) {
  const css = classCss(el);
  return /--Button-minHeight:\s*44px/.test(css) || /min-height:\s*44px/.test(css);
}

function declares(el, snippet) {
  let node = el;
  while (node && node !== document.body) {
    if (elementCss(node).includes(snippet)) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function subtreeHasRule(root, pattern) {
  const nodes = [root, ...root.querySelectorAll('*')];
  return nodes.some((node) => pattern.test(classCss(node)));
}

describe('Flight Details mobile roster editing (#362)', () => {
  beforeEach(() => {
    resetRosterTestIsolation();
    mockRoster.write = true;
    mockRoster.completed = false;
    mockRoster.details = buildDetails();
  });

  afterEach(() => {
    resetRosterTestIsolation();
    primeApi();
  });

  test('discards unsaved roster edits from Close and Discard Changes', async () => {
    const user = userEvent.setup();
    resetRosterTestIsolation();
    await renderRoster(390);
    const sheet = await openSheet(user, screen.getByRole('tabpanel', { name: 'Roster' }), 'Ada Example');
    const seat = within(sheet).getByRole('textbox', { name: 'Veteran Seat' });
    await user.clear(seat);
    await user.type(seat, '9Z');
    await user.click(within(sheet).getByRole('button', { name: 'Close' }));
    const dialog = await screen.findByRole('dialog', { name: 'Unsaved Changes' });
    await user.click(within(dialog).getByRole('button', { name: 'Discard Changes' }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
    });
    expect(api.updateVeteranSeat).not.toHaveBeenCalled();
  });

  test('shows unsaved roster changes when the drawer scrim is tapped', async () => {
    const user = userEvent.setup();
    resetRosterTestIsolation();
    await renderRoster(390);
    const sheet = await openSheet(user, screen.getByRole('tabpanel', { name: 'Roster' }), 'Ada Example');
    const seat = within(sheet).getByRole('textbox', { name: 'Veteran Seat' });
    await user.clear(seat);
    await user.type(seat, '9Z');
    await tapDrawerScrim(user);
    const dialog = await screen.findByRole('dialog', { name: 'Unsaved Changes' });
    expect(within(dialog).getByText(/this roster entry/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Discard Changes' }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
    });
  });

  test('includes the open sheet in the page unsaved-changes guard', async () => {
    const user = userEvent.setup();
    resetRosterTestIsolation();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');
    const seat = within(sheet).getByRole('textbox', { name: 'Veteran Seat' });
    await user.clear(seat);
    await user.type(seat, '9Z');

    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);

    expect(screen.queryByRole('link', { name: 'Ada Example' })).not.toBeInTheDocument();

    await tapDrawerScrim(user);
    const dialog = await screen.findByRole('dialog', { name: 'Unsaved Changes' });
    expect(within(dialog).getByText(/this roster entry/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Discard Changes' }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
    });
    expect(api.updateVeteranSeat).not.toHaveBeenCalled();

    const left = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(left);
    expect(left.defaultPrevented).toBe(false);
  });

  test('shows read-only cards, bus colors, and readiness text at 899px', async () => {
    const roster = await renderRoster(899);

    expect(within(roster).queryByRole('table')).not.toBeInTheDocument();
    const list = within(roster).getByRole('list', { name: 'Roster' });
    const ada = within(list).getByRole('article', { name: /Ada Example/ });

    expect(within(ada).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(ada).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(ada).queryByRole('checkbox')).not.toBeInTheDocument();

    const veteranLink = within(ada).getByRole('link', { name: 'Ada Example' });
    const guardianLink = within(ada).getByRole('link', { name: 'Gus Example' });
    expect(veteranLink).toHaveAttribute('data-tap-target', '44');
    expect(guardianLink).toHaveAttribute('data-tap-target', '44');
    expect(veteranLink).toHaveAttribute('href', expect.stringContaining('vet-ada'));

    expect(within(ada).getByText('Ready')).toBeVisible();
    expect(within(ada).getByText('Alpha Green')).toBeVisible();

    const mismatch = within(list).getByRole('article', { name: /Ned District/ });
    expect(within(mismatch).getByText(/Vet: Alpha Red/)).toBeInTheDocument();
    expect(within(mismatch).getByText(/Grd: Alpha White/)).toBeInTheDocument();
    expect(within(mismatch).getByRole('link', { name: 'Dana District' })).toHaveAttribute('data-tap-target', '44');
  });

  test('does not open the sheet when the card body is tapped', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const ada = rosterCard(roster, 'Ada Example');

    await user.click(within(ada).getByText('Ready'));
    await user.click(within(ada).getByText('Alpha Green'));

    expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  test('offers a 44px Edit button named for the veteran when the user can write', async () => {
    const roster = await renderRoster(390);
    const ada = rosterCard(roster, 'Ada Example');
    const edit = within(ada).getByRole('button', { name: 'Edit Ada Example' });
    expect(hasFortyFourMinHeight(edit)).toBe(true);

    expect(within(rosterCard(roster, 'Uma Unpaired')).getByRole('button', { name: 'Edit Uma Unpaired' })).toBeInTheDocument();
  });

  test('hides Edit and Add Guardian without records:write', async () => {
    mockRoster.write = false;
    const roster = await renderRoster(390);

    expect(within(roster).queryByRole('button', { name: /Edit / })).not.toBeInTheDocument();
    expect(within(roster).queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('hides Edit and Add Guardian on a completed flight', async () => {
    mockRoster.completed = true;
    const roster = await renderRoster(390);

    expect(within(roster).queryByRole('button', { name: /Edit / })).not.toBeInTheDocument();
    expect(within(roster).queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('opens a bottom-anchored modal sheet that traps focus and closes on Escape', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');

    expect(sheet).toHaveAttribute('aria-modal', 'true');
    expect(subtreeHasRule(sheet, /top:\s*auto[\s\S]{0,120}bottom:\s*0|bottom:\s*0[\s\S]{0,120}top:\s*auto/)).toBe(true);

    await user.tab();
    expect(sheet.contains(document.activeElement)).toBe(true);
    for (let step = 0; step < 8; step += 1) {
      await user.tab();
      expect(sheet.contains(document.activeElement)).toBe(true);
    }

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Unsaved Changes' })).not.toBeInTheDocument();
  });

  test('edits veteran bus and seat, and shows the guardian bus as read-only text', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');
    const view = within(sheet);
    const guardianSection = view.getByText(/guardian · gus example/i).closest('section');

    expect(view.getByRole('combobox', { name: 'Veteran Bus' })).toHaveTextContent('Alpha Green');
    expect(view.getByRole('textbox', { name: 'Veteran Seat' })).toHaveValue('1A');
    expect(view.queryByRole('combobox', { name: 'Guardian Bus' })).not.toBeInTheDocument();
    expect(within(guardianSection).getByText('Alpha Green')).toBeInTheDocument();
    expect(within(guardianSection).getByText(/follows the veteran/i)).toBeInTheDocument();
    expect(view.getByRole('textbox', { name: 'Guardian Seat' })).toHaveValue('1B');
  });

  test('shows waiver and See Medical toggles in Training Check-In Mode', async () => {
    const user = userEvent.setup();
    await renderRoster(390);
    const drawer = await openTrainingCheckIn(user, 'Gus Example');
    const view = within(drawer);

    expect(view.getByRole('button', { name: 'Waiver Signed' })).toHaveAttribute('aria-pressed', 'true');
    expect(view.getByRole('button', { name: 'See Medical' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('leaves guardian fields out when the veteran has no guardian', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Uma Unpaired');
    const view = within(sheet);

    expect(view.getByRole('combobox', { name: 'Veteran Bus' })).toBeInTheDocument();
    expect(view.getByRole('textbox', { name: 'Veteran Seat' })).toBeInTheDocument();
    expect(view.queryByRole('combobox', { name: 'Guardian Bus' })).not.toBeInTheDocument();
    expect(view.queryByRole('textbox', { name: 'Guardian Seat' })).not.toBeInTheDocument();
    expect(view.queryByRole('checkbox', { name: 'See medical' })).not.toBeInTheDocument();
    expect(view.queryByRole('checkbox', { name: 'Waiver' })).not.toBeInTheDocument();
    expect(view.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('lists None and ten buses by color name while storing Alpha1…Bravo5', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');

    await user.click(within(sheet).getByRole('combobox', { name: 'Veteran Bus' }));
    for (const [label, value] of BUS_CHOICES) {
      const option = screen.getByRole('option', { name: label });
      expect(option).toHaveAttribute('data-value', value);
    }
    expect(screen.getAllByRole('option')).toHaveLength(BUS_CHOICES.length);
  });

  test('writes the guardian bus when the veteran bus changes, without a guardian bus editor', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');
    const view = within(sheet);
    const guardianSection = view.getByText(/guardian · gus example/i).closest('section');

    expect(view.queryByRole('combobox', { name: 'Guardian Bus' })).not.toBeInTheDocument();
    expect(within(guardianSection).getByText(/follows the veteran/i)).toBeInTheDocument();

    await user.click(view.getByRole('combobox', { name: 'Veteran Bus' }));
    await user.click(screen.getByRole('option', { name: 'Alpha Red' }));
    expect(view.getByRole('combobox', { name: 'Veteran Bus' })).toHaveTextContent('Alpha Red');
    expect(view.getByRole('button', { name: 'Save' })).toBeEnabled();

    await user.click(view.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(api.updateVeteran).toHaveBeenCalledWith(
        'vet-ada',
        expect.objectContaining({ flight: expect.objectContaining({ bus: 'Alpha1' }) })
      );
    });
    expect(api.updateGuardian).toHaveBeenCalledWith(
      'grd-gus',
      expect.objectContaining({ flight: expect.objectContaining({ bus: 'Alpha1' }) })
    );
  });

  test('shows a mismatched guardian bus as read-only text', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ned District');
    const view = within(sheet);
    const guardianSection = view.getByText(/guardian · dana district/i).closest('section');

    expect(view.getByRole('combobox', { name: 'Veteran Bus' })).toHaveTextContent('Alpha Red');
    expect(view.queryByRole('combobox', { name: 'Guardian Bus' })).not.toBeInTheDocument();
    expect(within(guardianSection).getByText('Alpha White')).toBeInTheDocument();
    expect(within(guardianSection).getByText(/follows the veteran/i)).toBeInTheDocument();
    const alert = view.getByRole('alert');
    expect(alert).toHaveTextContent('Bus mismatch');
    expect(alert).toHaveTextContent('Veteran is on Alpha Red. Guardian is on Alpha White.');
    const useVeteranBus = within(alert).getByRole('button', { name: "Use veteran's bus" });
    expect(useVeteranBus).toBeInTheDocument();
    await user.click(useVeteranBus);
    expect(view.getByRole('button', { name: 'Save' })).toBeEnabled();
    expect(within(guardianSection).getByText('Alpha Red')).toBeInTheDocument();
  });

  test('keeps Cancel and Save in a sticky full-width footer with safe-area padding', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');
    const cancel = within(sheet).getByRole('button', { name: 'Cancel' });
    const save = within(sheet).getByRole('button', { name: 'Save' });

    expect(cancel).toHaveClass('MuiButton-fullWidth');
    expect(save).toHaveClass('MuiButton-fullWidth');
    expect(classCss(cancel)).toMatch(/--Button-minHeight:\s*44px/);
    expect(classCss(save)).toMatch(/--Button-minHeight:\s*44px/);
    expect(cancel).not.toHaveAttribute('style', expect.stringMatching(/min-height|minHeight/));
    expect(save).not.toHaveAttribute('style', expect.stringMatching(/min-height|minHeight/));
    expect(declares(cancel, 'safe-area-inset-bottom')).toBe(true);
    expect(declares(cancel, 'sticky')).toBe(true);
  });

  test('disables Save until a field differs from the values the sheet opened with', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');
    const view = within(sheet);
    const save = view.getByRole('button', { name: 'Save' });
    const cancel = view.getByRole('button', { name: 'Cancel' });
    const close = view.getByRole('button', { name: 'Close' });

    expect(save).toBeDisabled();
    expect(cancel).toBeEnabled();
    expect(close).toBeEnabled();

    const seat = view.getByRole('textbox', { name: 'Veteran Seat' });
    await user.clear(seat);
    await user.type(seat, '9Z');
    expect(save).toBeEnabled();

    await user.clear(seat);
    await user.type(seat, '1A');
    expect(save).toBeDisabled();
    expect(cancel).toBeEnabled();
  });

  test('saves only changed fields, updates the card, and toasts Saved', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');
    const view = within(sheet);

    await user.click(view.getByRole('combobox', { name: 'Veteran Bus' }));
    await user.click(screen.getByRole('option', { name: 'Alpha Red' }));
    const seat = view.getByRole('textbox', { name: 'Veteran Seat' });
    await user.clear(seat);
    await user.type(seat, '9Z');

    api.updateVeteranSeat.mockImplementation(async (id, nextSeat) => {
      const person = mockRoster.details.pairs
        .flatMap((pair) => pair.people)
        .find((entry) => entry.id === id);
      person.seat = nextSeat;
    });
    api.updateVeteran.mockImplementation(async (id, payload) => {
      const person = mockRoster.details.pairs
        .flatMap((pair) => pair.people)
        .find((entry) => entry.id === id);
      person.bus = payload.flight.bus;
    });
    api.updateGuardian.mockImplementation(async (id, payload) => {
      const person = mockRoster.details.pairs
        .flatMap((pair) => pair.people)
        .find((entry) => entry.id === id);
      person.bus = payload.flight.bus;
    });

    await user.click(view.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Saved');
    });
    expect(toast.success).not.toHaveBeenCalledWith(expect.stringMatching(/updated/i));
    expect(api.updateVeteranSeat).toHaveBeenCalledWith('vet-ada', '9Z');
    expect(api.updateVeteran).toHaveBeenCalledWith(
      'vet-ada',
      expect.objectContaining({ flight: expect.objectContaining({ bus: 'Alpha1' }) })
    );
    expect(api.updateGuardian).toHaveBeenCalledWith(
      'grd-gus',
      expect.objectContaining({ flight: expect.objectContaining({ bus: 'Alpha1' }) })
    );
    expect(api.updateGuardianSeat).not.toHaveBeenCalled();
    expect(api.updateGuardianWaiver).not.toHaveBeenCalled();
    expect(api.updateGuardianTrainingSeeDoc).not.toHaveBeenCalled();

    expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
    const ada = rosterCard(screen.getByRole('tabpanel', { name: 'Roster' }), 'Ada Example');
    expect(within(ada).getAllByText('Alpha Red').length).toBeGreaterThan(0);
  });

  test('keeps the check-in drawer open when the batched save fails', async () => {
    const user = userEvent.setup();
    await renderRoster(390);
    const drawer = await openTrainingCheckIn(user, 'Gus Example');
    const view = within(drawer);

    api.updateGuardian.mockRejectedValue(new Error('nope'));
    await user.click(view.getByRole('button', { name: 'See Medical' }));
    await user.click(view.getByRole('button', { name: /Check in & Next/ }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to save check-in');
    });
    expect(screen.getByLabelText('Training check-in drawer')).toBeInTheDocument();
    expect(view.getByRole('button', { name: 'See Medical' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('shows Saving… and disables the check-in drawer while the write is in progress', async () => {
    const user = userEvent.setup();
    await renderRoster(390);
    const drawer = await openTrainingCheckIn(user, 'Gus Example');
    const view = within(drawer);
    let release;
    api.updateGuardian.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        })
    );

    const middle = view.getByRole('textbox', { name: 'Middle name' });
    await user.clear(middle);
    await user.type(middle, 'Lee');
    await user.click(view.getByRole('button', { name: /Check in & Next/ }));

    expect(view.getByRole('button', { name: 'Saving…' })).toBeDisabled();
    expect(view.getByRole('textbox', { name: 'Middle name' })).toBeDisabled();
    expect(view.getByRole('textbox', { name: 'Mobile' })).toBeDisabled();
    expect(view.getByRole('button', { name: 'Waiver Signed' })).toBeDisabled();
    expect(view.getByRole('button', { name: 'See Medical' })).toBeDisabled();

    release({ ok: true });
    await waitFor(() => {
      expect(view.getByRole('button', { name: /Check in & Next/ })).toBeEnabled();
    });
  });

  test('asks before discarding unsaved roster edits and can return to the sheet', async () => {
    const user = userEvent.setup();
    resetRosterTestIsolation();
    const roster = await renderRoster(390);
    const link = within(rosterCard(roster, 'Ada Example')).getByRole('link', { name: 'Ada Example' });
    const sheet = await openSheet(user, roster, 'Ada Example');
    const seat = within(sheet).getByRole('textbox', { name: 'Veteran Seat' });
    await user.clear(seat);
    await user.type(seat, '9Z');
    await user.click(within(sheet).getByRole('button', { name: 'Cancel' }));

    const dialog = await screen.findByRole('dialog', { name: 'Unsaved Changes' });
    expect(within(dialog).getByText(/this roster entry/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog', { name: 'Unsaved Changes' })).not.toBeInTheDocument();
    const stillOpen = sheetFor();
    expect(within(stillOpen).getByRole('textbox', { name: 'Veteran Seat' })).toHaveValue('9Z');
    expect(api.updateVeteranSeat).not.toHaveBeenCalled();
  });

  test('keeps Flight Stops in the same page unsaved-changes guard', async () => {
    const user = userEvent.setup();
    await renderRoster(390);

    await user.click(screen.getByRole('tab', { name: /Stops & Stats/ }));
    await user.click(await screen.findByRole('button', { name: 'Stops' }));
    const stopsRegion = screen.getByRole('region', { name: 'Stops' });
    await user.click(within(stopsRegion).getByRole('button', { name: 'Add Alpha stop' }));

    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);

    await user.click(screen.getByRole('tab', { name: 'Roster' }));
    const roster = screen.getByRole('tabpanel', { name: 'Roster' });
    fireEvent.click(within(roster).getByRole('link', { name: 'Ada Example' }));
    const dialog = await screen.findByRole('dialog', { name: 'Unsaved Changes' });
    expect(within(dialog).getByText(/this flight/i)).toBeInTheDocument();
  });

  test('opens Add Guardian from the card, not from the sheet', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const uma = rosterCard(roster, 'Uma Unpaired');
    await user.click(within(uma).getByRole('button', { name: 'Add Guardian' }));

    expect(await screen.findByRole('dialog', { name: 'Add Guardian for Uma Unpaired' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
  });

  test('leaves Fix Bus Mismatches on the Assignments & Bus Check tab', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);

    expect(within(roster).queryByRole('button', { name: 'Fix Bus Mismatches' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Assignments & Bus Check' }));
    const assignments = screen.getByRole('tabpanel', { name: 'Assignments & Bus Check' });
    expect(within(assignments).getByRole('button', { name: 'Fix Bus Mismatches' })).toBeInTheDocument();
  });

  test('keeps status, readiness, and the other roster facts display-only in the sheet', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(390);
    const sheet = await openSheet(user, roster, 'Ada Example');
    const view = within(sheet);
    const displayOnly = [
      'Status',
      'Readiness',
      'Flight Group',
      'Crew',
      'Med Level',
      'Confirmed',
      'Medical form',
      'Limitations',
      'No Fly',
    ];

    for (const name of displayOnly) {
      expect(view.queryByRole('textbox', { name })).not.toBeInTheDocument();
      expect(view.queryByRole('combobox', { name })).not.toBeInTheDocument();
      expect(view.queryByRole('checkbox', { name })).not.toBeInTheDocument();
    }
    expect(view.queryByRole('button', { name: /expand/i })).not.toBeInTheDocument();
  });

  async function showVeteranTrainingFields(user) {
    await chooseView(user, 'Training');
    const focus = await screen.findByRole('button', { name: 'Guardians focus' });
    if (focus.getAttribute('aria-pressed') !== 'false') {
      await user.click(focus);
    }
    await within(screen.getByRole('tabpanel', { name: 'Roster' })).findByRole('list', { name: 'Roster' });
  }

  test('keeps the sheet open and rebases saved fields when one training write fails', async () => {
    const user = userEvent.setup();
    await renderRoster(390);
    await showVeteranTrainingFields(user);
    const sheet = await openSheet(user, screen.getByRole('tabpanel', { name: 'Roster' }), 'Ada Example');
    const view = within(sheet);

    const middle = view.getByRole('textbox', { name: 'Guardian Middle name' });
    await user.clear(middle);
    await user.type(middle, 'Lee');
    await user.click(view.getByRole('checkbox', { name: 'See medical' }));

    api.updateGuardian.mockImplementation(async (id, payload) => {
      const person = mockRoster.details.pairs
        .flatMap((pair) => pair.people)
        .find((entry) => entry.id === id);
      if (payload?.name?.middle !== undefined) {
        person.name_middle = payload.name.middle;
      }
    });
    api.updateGuardianTrainingSeeDoc.mockRejectedValue(new Error('nope'));

    await user.click(view.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to update See medical');
    });
    expect(screen.getByRole('heading', { name: EDIT_PAIR_HEADING })).toBeInTheDocument();
    expect(view.getByRole('textbox', { name: 'Guardian Middle name' })).toHaveValue('Lee');
    expect(view.getByRole('checkbox', { name: 'See medical' })).toBeChecked();
    expect(view.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  test('shows Saving… and disables the sheet while a training write is in progress', async () => {
    const user = userEvent.setup();
    await renderRoster(390);
    await showVeteranTrainingFields(user);
    const sheet = await openSheet(user, screen.getByRole('tabpanel', { name: 'Roster' }), 'Ada Example');
    const view = within(sheet);
    let release;
    api.updateGuardian.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        })
    );

    const middle = view.getByRole('textbox', { name: 'Guardian Middle name' });
    await user.clear(middle);
    await user.type(middle, 'Lee');
    await user.click(view.getByRole('button', { name: 'Save' }));

    expect(await within(sheet).findByText('Saving…')).toBeInTheDocument();
    expect(view.getByRole('textbox', { name: 'Guardian Middle name' })).toBeDisabled();
    expect(view.getByRole('checkbox', { name: 'Waiver' })).toBeDisabled();

    release({});
    await waitFor(() => {
      expect(within(sheet).queryByText('Saving…')).not.toBeInTheDocument();
    });
  });

  test('keeps inline grid editing at 900px and does not open a sheet', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster(900);

    expect(within(roster).getByRole('table')).toBeInTheDocument();
    expect(within(roster).queryByRole('list', { name: 'Roster' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Ada Example' })).not.toBeInTheDocument();

    const adaRow = within(roster).getByRole('link', { name: 'Ada Example' }).closest('tr');
    const seat = within(adaRow).getByDisplayValue('1A');
    await user.clear(seat);
    await user.type(seat, '9Z');
    await user.tab();

    await waitFor(() => {
      expect(api.updateVeteranSeat).toHaveBeenCalledWith('vet-ada', '9Z');
    });
    expect(toast.success).not.toHaveBeenCalledWith('Saved');
    expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
  });

});
