/**
 * Code review follow-ups for the Stops card (issue #321, items 8–10 and 16).
 * Helper copy is the contract for the implementation:
 * blank, longer than 16, a lone $, and any other disallowed character.
 */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

import Page from '../page';

const BLANK_HELP = 'Enter a stop label.';
const LENGTH_HELP = 'Use 16 characters or fewer.';
const DOLLAR_HELP = 'A stop label cannot be $.';
const CHARSET_HELP = "Use only letters, numbers, spaces, and . / & ' -.";
const SCHEMA_TOAST = 'Could not save stops. Check the labels and try again.';

let mockFlightId = 'flight-214';

jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (key === 'id' ? mockFlightId : null),
  }),
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn(),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    updateFlight: jest.fn(),
    completeFlight: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: () => true,
    hasAccess: true,
    permissions: [],
  }),
}));

jest.setTimeout(15000);

function flightDocument(overrides = {}) {
  return {
    _id: 'flight-214',
    _rev: '3-rev',
    type: 'Flight',
    name: 'May 2026',
    flight_date: '2020-01-01',
    capacity: 40,
    completed: false,
    stops: {
      alpha: ['IAD', 'ANC'],
      bravo: ['911'],
    },
    ...overrides,
  };
}

function detailsFor(name) {
  return {
    flight: {
      name,
      flight_date: '2020-01-01',
      capacity: 40,
    },
    stats: { flight: {}, tours: {}, buses: {} },
    pairs: [],
  };
}

function assignments() {
  return {
    counts: { veterans: 0, guardians: 0, remaining: 40 },
  };
}

function gate() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

async function renderLoadedPage() {
  render(<Page />);
  expect(await screen.findByRole('heading', { level: 4, name: 'May 2026' })).toBeInTheDocument();
}

async function expandStops(user) {
  const header = await screen.findByRole('button', { name: 'Stops' });
  if (header.getAttribute('aria-expanded') !== 'true') {
    await user.click(header);
  }
}

/**
 * Two clicks in one turn, before React can disable the button.
 * The handler has to ignore the second call itself (a ref), because
 * `saving` is still false until the next render.
 */
function invokeClickTwice(element) {
  const propsKey = Object.keys(element).find((key) => key.startsWith('__reactProps$'));
  const onClick = propsKey ? element[propsKey].onClick : undefined;
  if (typeof onClick !== 'function') {
    throw new Error('Save stops button is missing its click handler');
  }
  onClick();
  onClick();
}

describe('Stops card review follow-ups (issue #321)', () => {
  beforeEach(() => {
    mockFlightId = 'flight-214';
    sessionStorage.clear();
    api.getFlight.mockResolvedValue(flightDocument());
    api.getFlightDetails.mockResolvedValue(detailsFor('May 2026'));
    api.getFlightAssignments.mockResolvedValue(assignments());
    api.updateFlight.mockResolvedValue(flightDocument());
    toast.error.mockClear();
    toast.success.mockClear();
  });

  test('removes collapsed stop fields from the tab order and restores them when open', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();

    const collapsed = screen.getByRole('textbox', { name: 'Alpha stop 1', hidden: true });
    expect(collapsed.closest('[inert]')).not.toBeNull();

    await expandStops(user);
    const open = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    expect(open.closest('[inert]')).toBeNull();
  });

  test('explains a blank stop label', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();
    await expandStops(user);

    const field = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    await user.clear(field);
    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription(BLANK_HELP);
    expect(api.updateFlight).not.toHaveBeenCalled();
  });

  test('explains a stop label longer than 16 characters', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();
    await expandStops(user);

    const field = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    await user.clear(field);
    await user.type(field, '12345678901234567');
    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    expect(field).toHaveAccessibleDescription(LENGTH_HELP);
    expect(api.updateFlight).not.toHaveBeenCalled();
  });

  test('explains a stop label that is only a dollar sign', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();
    await expandStops(user);

    const field = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    await user.clear(field);
    await user.type(field, '$');
    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    expect(field).toHaveAccessibleDescription(DOLLAR_HELP);
    expect(api.updateFlight).not.toHaveBeenCalled();
  });

  test('explains a stop label that uses a disallowed character', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();
    await expandStops(user);

    const field = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    await user.clear(field);
    await user.type(field, 'A#1');
    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    expect(field).toHaveAccessibleDescription(CHARSET_HELP);
    expect(api.updateFlight).not.toHaveBeenCalled();
  });

  test('toasts when the saved document fails the stops schema', async () => {
    api.getFlight.mockResolvedValue(
      flightDocument({
        stops: {
          alpha: Array.from({ length: 11 }, (_, index) => `S${index}`),
          bravo: ['911'],
        },
      })
    );
    const user = userEvent.setup();
    await renderLoadedPage();
    await expandStops(user);

    await user.click(screen.getByRole('button', { name: 'Save stops' }));

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(SCHEMA_TOAST);
    expect(api.updateFlight).not.toHaveBeenCalled();
  });

  test('ignores a flight response that arrives after the page has moved to another id', async () => {
    const gates = {
      'flight-old': gate(),
      'flight-new': gate(),
    };
    const respond = (id) => gates[id].promise.then(() => id);
    api.getFlight.mockImplementation((id) =>
      respond(id).then(() =>
        flightDocument({
          _id: id,
          _rev: id === 'flight-new' ? '2-new' : '1-old',
          name: id === 'flight-new' ? 'New Route' : 'Old Route',
          stops: {
            alpha: [id === 'flight-new' ? 'NEWSTOP' : 'OLDSTOP'],
            bravo: ['911'],
          },
        })
      )
    );
    api.getFlightDetails.mockImplementation((id) =>
      respond(id).then(() => detailsFor(id === 'flight-new' ? 'New Route' : 'Old Route'))
    );
    api.getFlightAssignments.mockImplementation((id) => respond(id).then(() => assignments()));

    mockFlightId = 'flight-old';
    const view = render(<Page />);
    mockFlightId = 'flight-new';
    view.rerender(<Page />);

    await act(async () => {
      gates['flight-new'].resolve();
      await gates['flight-new'].promise;
    });

    expect(await screen.findByRole('heading', { level: 4, name: 'New Route' })).toBeInTheDocument();
    const user = userEvent.setup();
    await expandStops(user);
    const field = screen.getByRole('textbox', { name: 'Alpha stop 1' });
    await user.clear(field);
    await user.type(field, 'EDITED');

    await act(async () => {
      gates['flight-old'].resolve();
      await gates['flight-old'].promise;
    });

    expect(screen.getByRole('heading', { level: 4, name: 'New Route' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 4, name: 'Old Route' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Alpha stop 1' })).toHaveValue('EDITED');

    await user.click(screen.getByRole('button', { name: 'Save stops' }));
    await waitFor(() => expect(api.updateFlight).toHaveBeenCalled());
    expect(api.updateFlight.mock.calls[0][0]).toBe('flight-new');
  });

  test('blocks Complete Flight while stop edits are unsaved', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();

    const completeMatches = screen.getAllByRole('button', { name: 'Complete Flight', hidden: true });
    expect(completeMatches).toHaveLength(1);
    const tabs = screen.getByRole('tablist', { name: 'Flight details sections' });
    expect(completeMatches[0].compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const complete = completeMatches[0];
    expect(complete).toBeEnabled();

    await expandStops(user);
    await user.type(screen.getByRole('textbox', { name: 'Alpha stop 1' }), 'X');

    expect(screen.getByRole('button', { name: 'Complete Flight' })).toBeDisabled();
    expect(screen.queryByRole('dialog', { name: /complete flight/i })).not.toBeInTheDocument();
  });

  test('saves stops once when Save is activated twice in the same turn', async () => {
    const user = userEvent.setup();
    await renderLoadedPage();
    await expandStops(user);

    const save = screen.getByRole('button', { name: 'Save stops' });
    await act(async () => {
      invokeClickTwice(save);
    });

    expect(api.updateFlight).toHaveBeenCalledTimes(1);
  });
});
