/**
 * Failing tests for #362 — the mobile edit sheet follows the active roster view.
 * People here are fictional. Desktop inline editing is the payload reference.
 */
import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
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

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? 'flight-362' : null),
  }),
  useRouter: () => ({ push: jest.fn() }),
}));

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
    updateVeteranApparelShirtSize: jest.fn(),
    updateVeteranApparelJacketSize: jest.fn(),
    updateVeteranApparelNotes: jest.fn(),
    updateGuardianApparelShirtSize: jest.fn(),
    updateGuardianApparelJacketSize: jest.fn(),
    updateGuardianApparelNotes: jest.fn(),
    updateVeteranMailCallReceived: jest.fn(),
    updateVeteranMailCallAdopt: jest.fn(),
    updateVeteranMailCallNotes: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

const mockRoster = { details: null };

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));

jest.setTimeout(60000);

const EDIT_PAIR_HEADING = /^Edit pair ·/;

function sheetHeadingForView(viewLabel) {
  return `Edit pair · ${viewLabel}`;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildDetails() {
  const details = clone(flightDetailsPayload);
  for (const pair of details.pairs) {
    for (const person of pair.people) {
      person.name_middle = person.type === 'Veteran' ? 'Lou' : 'Lee';
      person.birth_date = '1979-08-02';
      person.apparel_shirt_size = 'L';
      person.apparel_jacket_size = 'L';
      person.apparel_notes = '';
      if (person.type === 'Guardian') {
        person.assigned_to = 'Pat Caller';
        person.flight_waiver = true;
        person.flight_training_see_doc = false;
        person.training_complete = true;
        person.flight_training_notes = 'Finished the Oct 1 session';
      }
      if (person.type === 'Veteran') {
        person.mail_call_adopt = false;
        person.mail_call_notes = '';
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
    completed: false,
  });
  api.getFlightDetails.mockImplementation(async () => clone(mockRoster.details));
  api.getFlightAssignments.mockResolvedValue(assignmentPayload);
  api.getVeteran.mockImplementation(async (id) => ({
    _id: id,
    _rev: '1-vet',
    type: 'Veteran',
    flight: { bus: 'Alpha4', seat: '1A' },
    call: { assigned_to: 'Pat Caller' },
  }));
  api.getGuardian.mockImplementation(async (id) => ({
    _id: id,
    _rev: '1-grd',
    type: 'Guardian',
    flight: { bus: 'Alpha4', seat: '1B', training_complete: true, training_notes: '' },
    call: { assigned_to: 'Pat Caller' },
  }));
  for (const method of [
    'updateVeteran',
    'updateGuardian',
    'updateVeteranSeat',
    'updateGuardianSeat',
    'updateGuardianWaiver',
    'updateGuardianTrainingSeeDoc',
    'updateVeteranApparelShirtSize',
    'updateVeteranApparelJacketSize',
    'updateVeteranApparelNotes',
    'updateGuardianApparelShirtSize',
    'updateGuardianApparelJacketSize',
    'updateGuardianApparelNotes',
    'updateVeteranMailCallReceived',
    'updateVeteranMailCallAdopt',
    'updateVeteranMailCallNotes',
  ]) {
    api[method].mockResolvedValue({});
  }
}

async function renderRoster(width = 390) {
  mockViewport(width);
  localStorage.clear();
  primeApi();
  render(<Page />);
  expect(await screen.findByRole('heading', { name: /Fall 2026 Flight/ })).toBeInTheDocument();
  return screen.getByRole('tabpanel', { name: 'Roster' });
}

function rosterCard(name) {
  const roster = screen.getByRole('tabpanel', { name: 'Roster' });
  const list = within(roster).getByRole('list', { name: 'Roster' });
  return within(list).getByRole('article', { name: new RegExp(name) });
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

/** Training starts with Guardians focus on. Turn it off so both people stay in the sheet. */
async function showVeteranTrainingFields(user) {
  await chooseView(user, 'Training');
  const focus = await screen.findByRole('button', { name: 'Guardians focus' });
  if (focus.getAttribute('aria-pressed') !== 'false') {
    await user.click(focus);
  }
}

async function openEdit(user, name) {
  await user.click(within(rosterCard(name)).getByRole('button', { name: `Edit ${name}` }));
  const title = await screen.findByRole('heading', { name: EDIT_PAIR_HEADING });
  const sheet = title.closest('[aria-modal="true"]');
  expect(sheet).toBeTruthy();
  return sheet;
}

function classCss(el) {
  if (!el) return '';
  const chunks = [];
  const visit = (rules) => {
    for (const rule of rules) {
      if (typeof rule.selectorText === 'string') {
        for (const className of el.classList) {
          if (rule.selectorText.includes(`.${className}`)) {
            chunks.push(rule.cssText);
          }
        }
      }
      if (rule.cssRules) {
        visit([...rule.cssRules]);
      }
    }
  };
  for (const styleSheet of document.styleSheets) {
    try {
      visit([...styleSheet.cssRules]);
    } catch {
      // Ignore sheets the browser will not expose.
    }
  }
  return chunks.join('\n');
}

function hasFortyFourMinHeight(el) {
  let node = el;
  for (let depth = 0; depth < 4 && node; depth += 1) {
    if (/--Button-minHeight:\s*44px/.test(classCss(node)) || /min-height:\s*44px/.test(classCss(node))) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function expectOrder(nodes) {
  for (let index = 0; index < nodes.length - 1; index += 1) {
    expect(nodes[index].compareDocumentPosition(nodes[index + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
}

describe('mobile roster sheet follows the active view (#362)', () => {
  beforeEach(() => {
    resetRosterTestIsolation();
    mockRoster.details = buildDetails();
  });

  afterEach(() => {
    resetRosterTestIsolation();
  });

  test('opens Ops as seat then bus for each person, with no other editors', async () => {
    const user = userEvent.setup();
    await renderRoster();
    const sheet = await openEdit(user, 'Ada Example');
    const view = within(sheet);

    expect(view.getByRole('heading', { name: sheetHeadingForView('Ops') })).toBeInTheDocument();
    expect(view.getByText(/Ada Example & Gus Example/)).toBeInTheDocument();
    expect(view.getByText(/veteran · ada example/i)).toBeInTheDocument();
    expect(view.getByText(/guardian · gus example/i)).toBeInTheDocument();

    const veteranSeat = view.getByRole('textbox', { name: 'Veteran Seat' });
    const veteranBus = view.getByRole('combobox', { name: 'Veteran Bus' });
    const guardianSeat = view.getByRole('textbox', { name: 'Guardian Seat' });
    const guardianSection = view.getByText(/guardian · gus example/i).closest('section');
    expectOrder([veteranSeat, veteranBus, guardianSeat]);
    expect(view.queryByRole('combobox', { name: 'Guardian Bus' })).not.toBeInTheDocument();
    expect(within(guardianSection).getByText('Alpha Green')).toBeInTheDocument();
    expect(within(guardianSection).getByText(/follows the veteran/i)).toBeInTheDocument();

    expect(view.queryByRole('checkbox', { name: 'Waiver' })).not.toBeInTheDocument();
    expect(view.queryByRole('checkbox', { name: 'See medical' })).not.toBeInTheDocument();
    expect(view.queryByRole('checkbox', { name: 'Mail call received' })).not.toBeInTheDocument();
    expect(view.queryByRole('combobox', { name: 'Veteran Shirt size' })).not.toBeInTheDocument();
  });

  test('saves Caller assigned-to for the veteran and the paired guardian', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await chooseView(user, 'Caller');
    const sheet = await openEdit(user, 'Ada Example');
    const view = within(sheet);

    expect(view.getByRole('heading', { name: sheetHeadingForView('Caller') })).toBeInTheDocument();
    expect(view.getByText(/veteran · ada example/i)).toBeInTheDocument();
    const assigned = view.getByRole('textbox', { name: 'Assigned to' });
    expect(assigned).toHaveValue('Pat Caller');
    expect(view.queryByRole('textbox', { name: 'Guardian Assigned to' })).not.toBeInTheDocument();
    expect(view.queryByRole('alert')).not.toBeInTheDocument();
    expect(view.queryByText(/Sync guardian to veteran/i)).not.toBeInTheDocument();
    const guardianSection = view.getByText(/guardian · gus example/i).closest('section');
    expect(within(guardianSection).getByText(/Pat Caller/)).toBeInTheDocument();
    expect(view.queryByRole('checkbox', { name: 'Confirmed' })).not.toBeInTheDocument();
    expect(view.queryByRole('textbox', { name: 'Phone' })).not.toBeInTheDocument();

    await user.clear(assigned);
    await user.type(assigned, 'Sam Caller');
    await user.click(view.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Saved');
    });
    expect(api.updateVeteran).toHaveBeenCalledWith(
      'vet-ada',
      expect.objectContaining({ call: expect.objectContaining({ assigned_to: 'Sam Caller' }) })
    );
    expect(api.updateGuardian).toHaveBeenCalledWith(
      'grd-gus',
      expect.objectContaining({ call: expect.objectContaining({ assigned_to: 'Sam Caller' }) })
    );
    expect(api.updateVeteran.mock.invocationCallOrder[0]).toBeLessThan(api.updateGuardian.mock.invocationCallOrder[0]);
  });

  test('does not show a caller sync alert when editing an in-sync pair', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await chooseView(user, 'Caller');
    const sheet = await openEdit(user, 'Ada Example');
    const view = within(sheet);
    const assigned = view.getByRole('textbox', { name: 'Assigned to' });

    await user.clear(assigned);
    await user.type(assigned, 'Sam Caller');

    expect(view.queryByRole('alert')).not.toBeInTheDocument();
    expect(view.queryByText(/Sync guardian to veteran/i)).not.toBeInTheDocument();
  });

  test('syncs a mismatched guardian caller from an alert, outside the field map', async () => {
    const user = userEvent.setup();
    const ada = mockRoster.details.pairs.find((pair) => pair.people.some((person) => person.id === 'vet-ada'));
    ada.people.find((person) => person.type === 'Guardian').assigned_to = 'Riley Caller';
    await renderRoster();
    await chooseView(user, 'Caller');
    const sheet = await openEdit(user, 'Ada Example');
    const view = within(sheet);

    const alert = view.getByRole('alert');
    expect(alert).toHaveTextContent('Sync guardian to veteran');
    expect(alert).toHaveClass('MuiAlert-standardWarning');
    const sync = within(alert).getByRole('button', { name: /sync/i });
    expect(sync).toHaveClass('MuiButton-outlined');
    expect(hasFortyFourMinHeight(sync)).toBe(true);
    expect(view.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.click(sync);
    expect(view.getByRole('button', { name: 'Save' })).toBeEnabled();
    await user.click(view.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.updateGuardian).toHaveBeenCalledWith(
        'grd-gus',
        expect.objectContaining({ call: expect.objectContaining({ assigned_to: 'Pat Caller' }) })
      );
    });
    expect(api.updateVeteran).not.toHaveBeenCalled();
  });

  test('hides Edit on the Medical view', async () => {
    const user = userEvent.setup();
    const roster = await renderRoster();
    await chooseView(user, 'Medical');

    expect(within(roster).queryAllByRole('button', { name: /Edit / })).toHaveLength(0);
    expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();

    await user.click(within(rosterCard('Ada Example')).getByText('Ready'));
    expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();

    await chooseView(user, 'Ops');
    expect(within(screen.getByRole('tabpanel', { name: 'Roster' })).getByRole('button', { name: 'Edit Ada Example' })).toBeInTheDocument();
  });

  test('saves only the guardian jacket size from Apparel', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await chooseView(user, 'Apparel');
    const sheet = await openEdit(user, 'Ada Example');
    const view = within(sheet);

    expect(view.getByRole('heading', { name: sheetHeadingForView('Apparel') })).toBeInTheDocument();
    expectOrder([
      view.getByRole('combobox', { name: 'Veteran Shirt size' }),
      view.getByRole('combobox', { name: 'Veteran Jacket size' }),
      view.getByRole('textbox', { name: 'Veteran Apparel notes' }),
      view.getByRole('combobox', { name: 'Guardian Shirt size' }),
      view.getByRole('combobox', { name: 'Guardian Jacket size' }),
      view.getByRole('textbox', { name: 'Guardian Apparel notes' }),
    ]);

    await user.click(view.getByRole('combobox', { name: 'Guardian Jacket size' }));
    await user.click(screen.getByRole('option', { name: 'M' }));
    await user.click(view.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.updateGuardianApparelJacketSize).toHaveBeenCalledWith('grd-gus', 'M');
    });
    expect(api.updateVeteranApparelJacketSize).not.toHaveBeenCalled();
    expect(api.updateGuardianApparelShirtSize).not.toHaveBeenCalled();
    expect(api.updateGuardianApparelNotes).not.toHaveBeenCalled();
  });

  test('shows a stored apparel size that is not in the option list', async () => {
    const user = userEvent.setup();
    const ada = mockRoster.details.pairs.find((pair) => pair.people.some((person) => person.id === 'vet-ada'));
    ada.people.find((person) => person.type === 'Veteran').apparel_shirt_size = 'XXL';
    ada.people.find((person) => person.type === 'Guardian').apparel_jacket_size = 'XXL';
    await renderRoster();
    await chooseView(user, 'Apparel');
    const sheet = await openEdit(user, 'Ada Example');
    const view = within(sheet);

    expect(view.getByRole('combobox', { name: 'Veteran Shirt size' })).toHaveTextContent('XXL');
    expect(view.getByRole('combobox', { name: 'Guardian Jacket size' })).toHaveTextContent('XXL');
    await user.click(view.getByRole('combobox', { name: 'Veteran Shirt size' }));
    expect(screen.getByRole('option', { name: 'XXL' })).toBeInTheDocument();
  });

  test('lays out Training fields in desktop column order for both people', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await showVeteranTrainingFields(user);
    const sheet = await openEdit(user, 'Ada Example');
    const view = within(sheet);

    expect(view.getByRole('heading', { name: sheetHeadingForView('Training') })).toBeInTheDocument();
    expectOrder([
      view.getByRole('textbox', { name: 'Veteran Middle name' }),
      view.getByRole('textbox', { name: 'Veteran Mobile phone' }),
      view.getByRole('checkbox', { name: 'Mail call received' }),
      view.getByRole('checkbox', { name: 'Mail call adoption' }),
      view.getByRole('textbox', { name: 'Guardian Middle name' }),
      view.getByRole('textbox', { name: 'Guardian Mobile phone' }),
      view.getByRole('checkbox', { name: 'Training complete' }),
      view.getByRole('textbox', { name: 'Training notes' }),
      view.getByRole('checkbox', { name: 'Waiver' }),
      view.getByRole('checkbox', { name: 'See medical' }),
    ]);
    expect(view.queryByRole('textbox', { name: 'DOB' })).not.toBeInTheDocument();
    expect(view.getByText(/Training type/)).toBeInTheDocument();
    expect(view.getByText('See medical')).toBeInTheDocument();
  });

  test('with Guardians focus, edits the guardian and still edits an unpaired veteran', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await chooseView(user, 'Training');

    await user.click(within(rosterCard('Ada Example')).getByRole('button', { name: 'Edit Ada Example' }));
    const pairedTitle = await screen.findByRole('heading', { name: sheetHeadingForView('Training') });
    const paired = pairedTitle.closest('[aria-modal="true"]');
    expect(within(paired).getByText(/Ada Example & Gus Example/)).toBeInTheDocument();
    expect(within(paired).getByRole('heading', { name: 'Guardian · Gus Example' })).toBeInTheDocument();
    expect(within(paired).getByText(/guardian · gus example/i)).toBeInTheDocument();
    expect(within(paired).queryByText(/veteran · ada example/i)).not.toBeInTheDocument();
    expect(within(paired).getByRole('textbox', { name: 'Guardian Middle name' })).toBeInTheDocument();
    expect(within(paired).queryByRole('textbox', { name: 'Veteran Middle name' })).not.toBeInTheDocument();
    await user.click(within(paired).getByRole('button', { name: 'Close' }));

    const unpaired = await openEdit(user, 'Uma Unpaired');
    expect(within(unpaired).getByRole('heading', { name: EDIT_PAIR_HEADING })).toBeInTheDocument();
    expect(within(unpaired).getByText(/Uma Unpaired · Unpaired/)).toBeInTheDocument();
    expect(within(unpaired).getByRole('textbox', { name: 'Veteran Middle name' })).toBeInTheDocument();
    expect(within(unpaired).queryByRole('textbox', { name: 'Guardian Middle name' })).not.toBeInTheDocument();
  });

  test('saves Mail Call notes for the veteran only', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await chooseView(user, 'Mail Call');
    const sheet = await openEdit(user, 'Ned District');
    const view = within(sheet);

    expect(view.getByRole('heading', { name: sheetHeadingForView('Mail Call') })).toBeInTheDocument();
    expect(view.getByText(/veteran · ned district/i)).toBeInTheDocument();
    expect(view.queryByText(/guardian ·/i)).not.toBeInTheDocument();
    expect(view.getByRole('checkbox', { name: 'Mail call received' })).toBeChecked();
    expect(view.getByRole('checkbox', { name: 'Mail call adoption' })).not.toBeChecked();
    const notes = view.getByRole('textbox', { name: 'Mail call notes' });
    await user.type(notes, 'Left at the desk');
    await user.click(view.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(api.updateVeteranMailCallNotes).toHaveBeenCalledWith('vet-ned', 'Left at the desk');
    });
    expect(api.updateGuardian).not.toHaveBeenCalled();
    expect(api.updateVeteranMailCallReceived).not.toHaveBeenCalled();
  });

  test('omits the guardian section when the veteran has no guardian', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await chooseView(user, 'Apparel');
    const sheet = await openEdit(user, 'Uma Unpaired');
    const view = within(sheet);

    expect(view.getByRole('combobox', { name: 'Veteran Shirt size' })).toBeInTheDocument();
    expect(view.queryByText(/guardian ·/i)).not.toBeInTheDocument();
    expect(view.queryByRole('combobox', { name: 'Guardian Shirt size' })).not.toBeInTheDocument();
    expect(view.queryByRole('textbox', { name: 'Guardian Apparel notes' })).not.toBeInTheDocument();
  });

  test('keeps the view that was open, then shows the new view after the sheet closes', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await showVeteranTrainingFields(user);
    const training = await openEdit(user, 'Ada Example');
    expect(within(training).getByRole('heading', { name: sheetHeadingForView('Training') })).toBeInTheDocument();
    expect(within(training).getByRole('checkbox', { name: 'Waiver' })).toBeInTheDocument();

    await user.click(within(training).getByRole('checkbox', { name: 'Waiver' }));
    await user.click(within(training).getByRole('button', { name: 'Cancel' }));
    const dialog = await screen.findByRole('dialog', { name: 'Unsaved Changes' });
    await user.click(within(dialog).getByRole('button', { name: 'Discard Changes' }));
    await waitFor(
      () => {
        expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    await chooseView(user, 'Mail Call');
    const mail = await openEdit(user, 'Ada Example');
    expect(within(mail).getByRole('heading', { name: sheetHeadingForView('Mail Call') })).toBeInTheDocument();
    expect(within(mail).getByRole('textbox', { name: 'Mail call notes' })).toBeInTheDocument();
    expect(within(mail).queryByRole('checkbox', { name: 'Waiver' })).not.toBeInTheDocument();
  });

  test('still writes the guardian bus when the veteran bus changes', async () => {
    const user = userEvent.setup();
    await renderRoster();
    const sheet = await openEdit(user, 'Ada Example');
    const view = within(sheet);
    expect(view.getByRole('heading', { name: sheetHeadingForView('Ops') })).toBeInTheDocument();
    const guardianSection = view.getByText(/guardian · gus example/i).closest('section');

    expect(view.queryByRole('combobox', { name: 'Guardian Bus' })).not.toBeInTheDocument();
    expect(within(guardianSection).getByText(/follows the veteran/i)).toBeInTheDocument();
    await user.click(view.getByRole('combobox', { name: 'Veteran Bus' }));
    await user.click(screen.getByRole('option', { name: 'Alpha Red' }));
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

  test.each([
    ['Ops', 'Veteran Seat', '9Z', 'updateVeteranSeat', ['vet-ada', '9Z']],
    ['Apparel', 'Guardian Jacket size', 'M', 'updateGuardianApparelJacketSize', ['grd-gus', 'M']],
    ['Mail Call', 'Mail call notes', 'Left at the desk', 'updateVeteranMailCallNotes', ['vet-ned', 'Left at the desk']],
  ])('matches the desktop %s write for one changed field', async (viewName, control, next, method, expected) => {
    const user = userEvent.setup();
    await renderRoster(390);
    await chooseView(user, viewName);
    const person = viewName === 'Mail Call' ? 'Ned District' : 'Ada Example';
    const sheet = await openEdit(user, person);
    const controlNode = within(sheet).getByRole(viewName === 'Ops' ? 'textbox' : viewName === 'Apparel' ? 'combobox' : 'textbox', {
      name: control,
    });
    if (viewName === 'Apparel') {
      await user.click(controlNode);
      await user.click(screen.getByRole('option', { name: next }));
    } else if (viewName === 'Ops') {
      await user.clear(controlNode);
      await user.type(controlNode, next);
    } else {
      await user.type(controlNode, next);
    }
    await user.click(within(sheet).getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(api[method]).toHaveBeenCalledWith(...expected);
    });
    const mobileCalls = api[method].mock.calls.map((call) => [...call]);

    cleanup();
    api[method].mockClear();
    await renderRoster(1280);
    await chooseView(user, viewName);
    const roster = screen.getByRole('tabpanel', { name: 'Roster' });
    if (viewName === 'Ops') {
      const row = within(roster).getByRole('link', { name: 'Ada Example' }).closest('tr');
      const seat = within(row).getByDisplayValue('1A');
      await user.clear(seat);
      await user.type(seat, next);
      await user.tab();
    } else if (viewName === 'Apparel') {
      const row = within(roster).getByRole('link', { name: 'Gus Example' }).closest('tr');
      await user.click(within(row).getByRole('combobox', { name: 'Jacket size' }));
      await user.click(screen.getByRole('option', { name: 'M' }));
    } else {
      const row = within(roster).getByRole('link', { name: 'Ned District' }).closest('tr');
      const notes = within(row).getByRole('textbox', { name: 'Mail call notes' });
      await user.click(notes);
      await user.type(notes, next);
      await user.tab();
    }
    await waitFor(() => {
      expect(api[method]).toHaveBeenCalledWith(...expected);
    });
    expect(api[method].mock.calls.map((call) => [...call])).toEqual(mobileCalls);
  });

  test('matches the desktop Caller write, veteran before guardian', async () => {
    const user = userEvent.setup();
    await renderRoster(390);
    await chooseView(user, 'Caller');
    const sheet = await openEdit(user, 'Ada Example');
    const assigned = within(sheet).getByRole('textbox', { name: 'Assigned to' });
    await user.clear(assigned);
    await user.type(assigned, 'Sam Caller');
    await user.click(within(sheet).getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(api.updateVeteran).toHaveBeenCalledWith(
        'vet-ada',
        expect.objectContaining({ call: expect.objectContaining({ assigned_to: 'Sam Caller' }) })
      );
    });
    expect(api.updateVeteran.mock.invocationCallOrder[0]).toBeLessThan(api.updateGuardian.mock.invocationCallOrder[0]);
    const mobileVeteran = api.updateVeteran.mock.calls.map((call) => [...call]);
    const mobileGuardian = api.updateGuardian.mock.calls.map((call) => [...call]);

    cleanup();
    api.updateVeteran.mockClear();
    api.updateGuardian.mockClear();
    await renderRoster(1280);
    await chooseView(user, 'Caller');
    const row = within(screen.getByRole('tabpanel', { name: 'Roster' })).getByRole('link', { name: 'Ada Example' }).closest('tr');
    const desktopAssigned = within(row).getByDisplayValue('Pat Caller');
    await user.clear(desktopAssigned);
    await user.type(desktopAssigned, 'Sam Caller');
    await user.tab();
    await waitFor(() => {
      expect(api.updateVeteran).toHaveBeenCalledWith(
        'vet-ada',
        expect.objectContaining({ call: expect.objectContaining({ assigned_to: 'Sam Caller' }) })
      );
    });
    expect(api.updateVeteran.mock.invocationCallOrder[0]).toBeLessThan(api.updateGuardian.mock.invocationCallOrder[0]);
    expect(api.updateVeteran.mock.calls.map((call) => [...call])).toEqual(mobileVeteran);
    expect(api.updateGuardian.mock.calls.map((call) => [...call])).toEqual(mobileGuardian);
  });

  test('matches the desktop Training write for the guardian middle name', async () => {
    const user = userEvent.setup();
    await renderRoster(390);
    await chooseView(user, 'Training');
    await user.click(within(rosterCard('Ada Example')).getByRole('button', { name: 'Edit Ada Example' }));
    const title = await screen.findByRole('heading', { name: EDIT_PAIR_HEADING });
    const sheet = title.closest('[aria-modal="true"]');
    const middle = within(sheet).getByRole('textbox', { name: 'Guardian Middle name' });
    await user.clear(middle);
    await user.type(middle, 'Lou');
    await user.click(within(sheet).getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(api.updateGuardian).toHaveBeenCalledWith(
        'grd-gus',
        expect.objectContaining({ name: expect.objectContaining({ middle: 'Lou' }) })
      );
    });
    const mobileCalls = api.updateGuardian.mock.calls.map((call) => [...call]);

    cleanup();
    api.updateGuardian.mockClear();
    await renderRoster(1280);
    await chooseView(user, 'Training');
    const row = within(screen.getByRole('tabpanel', { name: 'Roster' })).getByRole('link', { name: 'Gus Example' }).closest('tr');
    const desktopMiddle = within(row).getByRole('textbox', { name: 'Middle name' });
    await user.clear(desktopMiddle);
    await user.type(desktopMiddle, 'Lou');
    await user.tab();
    await waitFor(() => {
      expect(api.updateGuardian).toHaveBeenCalledWith(
        'grd-gus',
        expect.objectContaining({ name: expect.objectContaining({ middle: 'Lou' }) })
      );
    });
    expect(api.updateGuardian.mock.calls.map((call) => [...call])).toEqual(mobileCalls);
  });

  test('keeps the main controls at least 44px in every editable view', async () => {
    const user = userEvent.setup();
    await renderRoster();
    const views = [
      ['Ops', 'Ada Example', [['textbox', 'Veteran Seat'], ['combobox', 'Veteran Bus'], ['textbox', 'Guardian Seat']]],
      ['Caller', 'Ada Example', [['textbox', 'Assigned to']]],
      ['Apparel', 'Ada Example', [['combobox', 'Veteran Shirt size'], ['combobox', 'Guardian Jacket size']]],
      ['Training', 'Ada Example', [['textbox', 'Guardian Middle name'], ['checkbox', 'See medical']]],
      ['Mail Call', 'Ned District', [['checkbox', 'Mail call received'], ['textbox', 'Mail call notes']]],
    ];

    for (const [viewName, person, controls] of views) {
      await chooseView(user, viewName);
      await user.click(within(rosterCard(person)).getByRole('button', { name: `Edit ${person}` }));
      const title = await screen.findByRole('heading', { name: EDIT_PAIR_HEADING });
      const sheet = title.closest('[aria-modal="true"]');
      const view = within(sheet);
      if (viewName === 'Ops') {
        expect(view.queryByRole('combobox', { name: 'Guardian Bus' })).not.toBeInTheDocument();
      }
      for (const [role, name] of controls) {
        expect(hasFortyFourMinHeight(view.getByRole(role, { name }))).toBe(true);
      }
      expect(hasFortyFourMinHeight(view.getByRole('button', { name: 'Cancel' }))).toBe(true);
      expect(hasFortyFourMinHeight(view.getByRole('button', { name: 'Save' }))).toBe(true);
      await user.click(view.getByRole('button', { name: 'Close' }));
      await waitFor(() => {
        expect(screen.queryByRole('heading', { name: EDIT_PAIR_HEADING })).not.toBeInTheDocument();
      });
    }
  });

  test('asks before discarding an Apparel edit', async () => {
    const user = userEvent.setup();
    await renderRoster();
    await chooseView(user, 'Apparel');
    const sheet = await openEdit(user, 'Ada Example');
    const notes = within(sheet).getByRole('textbox', { name: 'Veteran Apparel notes' });
    await user.type(notes, 'Blue jacket');
    await user.click(within(sheet).getByRole('button', { name: 'Cancel' }));

    const dialog = await screen.findByRole('dialog', { name: 'Unsaved Changes' });
    expect(within(dialog).getByText(/this roster entry/i)).toBeInTheDocument();
    expect(api.updateVeteranApparelNotes).not.toHaveBeenCalled();
  });
});
