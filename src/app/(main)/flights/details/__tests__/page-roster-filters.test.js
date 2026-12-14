import React, { Profiler } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { toast } from '@/components/core/toaster';
import { ACTIVITY_PRESET_STORAGE_KEY, ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { openFlightPacketPdf } from '@/components/main/reports/flight-packet-pdf';
import { api } from '@/lib/api';

import { openAssignmentsTab } from '../test-fixtures/flight-details-navigation';
import {
  chooseColumns,
  chooseIssuesOnly,
  chooseViewPreset,
  closeRosterFilters,
  openCrewFilterOptions,
  openRosterFilters,
  resetRosterFilters,
  rosterToolbar,
  setCrewFilter,
  setGuardiansFocus,
  setPlaneFilter,
  sortCombobox,
  toggleMissingMailOnly,
  toggleNoGuardian,
  viewButton,
} from '../test-fixtures/roster-toolbar-interaction';

import Page from '../page';

import {
  FlightDetailsPageUnderTest,
  resetFlightDetailsNavigationMock,
  rosterControlParam,
  rosterUrlHas,
  seedRosterControlsInUrl,
} from '@/test/flight-details-navigation-mock';
import { mockViewport } from '../test-fixtures/roster-screen-fixture';

beforeEach(() => {
  mockViewport(1280);
  resetFlightDetailsNavigationMock('flight-214');
});

jest.mock('next/navigation', () => {
  const { createFlightDetailsNavigationMock } = require('@/test/flight-details-navigation-mock');
  return createFlightDetailsNavigationMock('flight-214');
});

jest.mock('@/lib/api', () => ({
  api: {
    getFlight: jest.fn().mockResolvedValue({
      _id: 'flight-214',
      _rev: '1-rev',
      type: 'Flight',
      name: 'May 2026',
      flight_date: '2026-05-01',
      capacity: 40,
      completed: false,
    }),
    getFlightDetails: jest.fn(),
    getFlightAssignments: jest.fn(),
    runReport: jest.fn(),
  },
}));

jest.mock('@/components/main/reports/flight-packet-pdf', () => ({
  openFlightPacketPdf: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  },
}));

const mockCan = jest.fn(() => true);

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: (permission) => mockCan(permission),
    hasAccess: true,
    permissions: [],
  }),
}));

// Full-roster integration cases (post-#422 toolbar/filters) can exceed 15s under CI `--maxWorkers=2`.
jest.setTimeout(60000);

function veteran(overrides) {
  return {
    type: 'Veteran',
    bus: 'Alpha1',
    seat: '1A',
    confirmed: true,
    medical_form: true,
    medical_level: 'Level 1',
    nofly: false,
    ...overrides,
  };
}

function guardian(overrides) {
  return {
    type: 'Guardian',
    bus: 'Alpha1',
    seat: '1B',
    confirmed: true,
    medical_form: true,
    training_complete: true,
    training: 'Complete',
    nofly: false,
    ...overrides,
  };
}

const paired = {
  pairId: 'paired',
  busMismatch: false,
  missingPairedPerson: false,
  people: [
    veteran({ id: 'vet-paired', name_first: 'Pat', name_last: 'Paired', mail_call_received: true }),
    guardian({ id: 'grd-paired', name_first: 'Gail', name_last: 'Guardian' }),
  ],
};

const unpaired = {
  pairId: 'unpaired',
  busMismatch: false,
  missingPairedPerson: false,
  people: [veteran({ id: 'vet-unpaired', name_first: 'Uma', name_last: 'Unpaired' })],
};

const noFlyPair = {
  pairId: 'nofly-guardian',
  busMismatch: false,
  missingPairedPerson: false,
  people: [
    veteran({ id: 'vet-dc', name_first: 'Ned', name_last: 'District', mail_call_received: true }),
    guardian({
      id: 'grd-dc',
      name_first: 'Dana',
      name_last: 'District',
      nofly: true,
    }),
  ],
};

const crew = {
  pairId: 'crew',
  busMismatch: false,
  missingPairedPerson: false,
  people: [guardian({ id: 'grd-crew', name_first: 'Casey', name_last: 'Crew' })],
};


describe('Flight details roster — unpaired veterans (issue #214)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        completed: false,
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: {
        flight: { Alpha: 3, Bravo: 0, None: 0 },
        tours: { Alpha: 3, Bravo: 0, None: 0 },
        buses: { Alpha1: 3 },
      },
      pairs: [paired, unpaired, noFlyPair, crew],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: {
        veterans: 3,
        guardians: 3,
        veteransConfirmed: 3,
        guardiansConfirmed: 3,
        remaining: 10,
      },
    });
  });

  test('treats a veteran with no guardian as a status issue and filters with No guardian', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pat Paired' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ned District' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Casey Crew' })).toBeInTheDocument();

    const umaRow = screen.getByRole('link', { name: 'Uma Unpaired' }).closest('tr');
    expect(within(umaRow).getByText('Needs guardian')).toBeInTheDocument();
    expect(within(umaRow).queryByText('Ready')).not.toBeInTheDocument();

    const patRow = screen.getByRole('link', { name: 'Pat Paired' }).closest('tr');
    expect(within(patRow).getByText('Ready')).toBeInTheDocument();

    const nedRow = screen.getByRole('link', { name: 'Ned District' }).closest('tr');
    expect(within(nedRow).getByText('Ready')).toBeInTheDocument();
    expect(within(nedRow).queryByText('Needs guardian')).not.toBeInTheDocument();

    expect(screen.getByText('Showing all 4 pairs')).toBeInTheDocument();

    await toggleNoGuardian(user);

    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Pat Paired' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Casey Crew' })).not.toBeInTheDocument();
    expect(screen.getByText('Showing 1 of 4 pairs')).toBeInTheDocument();

    await waitFor(() => {
      expect(rosterUrlHas('noGuardian', '1')).toBe(true);
    });

    await resetRosterFilters(user);

    expect(await screen.findByRole('link', { name: 'Pat Paired' })).toBeInTheDocument();
    await waitFor(() => {
      expect(rosterUrlHas('noGuardian', '1')).toBe(false);
    });
  });

  test('Issues Only includes an otherwise complete unpaired veteran', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();

    await chooseIssuesOnly(user);

    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Pat Paired' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned District' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Casey Crew' })).not.toBeInTheDocument();
  });

  test('stops rendering once the roster is idle, including after No guardian toggles', async () => {
    const user = userEvent.setup();
    let commits = 0;
    render(
      <Profiler id="flight-roster" onRender={() => { commits += 1; }}>
        <FlightDetailsPageUnderTest Page={Page} />
      </Profiler>
    );

    expect(await screen.findByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByText('Needs guardian')).toBeInTheDocument();

    async function waitUntilRenderIdle() {
      let previous = -1;
      let stablePolls = 0;
      let idleCommits = commits;
      await waitFor(
        () => {
          if (commits === previous) {
            stablePolls += 1;
          } else {
            stablePolls = 0;
            previous = commits;
          }
          idleCommits = commits;
          expect(stablePolls).toBeGreaterThanOrEqual(3);
        },
        { timeout: 5000, interval: 50 }
      );
      return idleCommits;
    }

    // eslint-disable-next-line testing-library/render-result-naming-convention -- profiler idle count, not a render result
    const baselineProfilerCommits = await waitUntilRenderIdle();
    await toggleNoGuardian(user);
    expect(screen.queryByRole('link', { name: 'Pat Paired' })).not.toBeInTheDocument();
    await toggleNoGuardian(user);
    expect(screen.getByRole('link', { name: 'Pat Paired' })).toBeInTheDocument();

    // eslint-disable-next-line testing-library/render-result-naming-convention -- profiler idle count, not a render result
    const toggleProfilerCommits = await waitUntilRenderIdle();
    expect(toggleProfilerCommits).toBeGreaterThanOrEqual(baselineProfilerCommits);
    expect(screen.getByText('Needs guardian')).toBeInTheDocument();
  });
});

const trainingDetails = {
  flight: {
    name: 'Oct 2026',
    completed: false,
    flight_date: '2026-10-10',
    capacity: 40,
  },
  stats: {
    flight: { Alpha: 2, Bravo: 0, None: 0 },
    tours: { Alpha: 2, Bravo: 0, None: 0 },
    buses: { Alpha2: 2 },
  },
  pairs: [
    {
      pairId: 'main-pair',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        veteran({
          id: 'vet-main',
          name_first: 'Dawn',
          name_last: 'Brust',
          name_middle: 'M',
          phone_mbl: '414-111-1111',
          birth_date: '1945-01-02',
        }),
        guardian({
          id: 'grd-main',
          name_first: 'Gail',
          name_last: 'Main',
          name_middle: 'Marie',
          phone_mbl: '414-327-5999',
          birth_date: '1969-05-07',
          training: 'Main',
          training_complete: false,
          flight_training_notes: 'Passport later',
          flight_waiver: true,
          flight_training_see_doc: true,
        }),
      ],
    },
    {
      pairId: 'web-pair',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        veteran({ id: 'vet-web', name_first: 'Wes', name_last: 'Webber' }),
        guardian({
          id: 'grd-web',
          name_first: 'Wendy',
          name_last: 'Web',
          training: 'Web',
          training_complete: true,
          flight_training_notes: '',
          flight_waiver: false,
          flight_training_see_doc: false,
        }),
      ],
    },
    {
      pairId: 'solo',
      busMismatch: false,
      missingPairedPerson: false,
      people: [veteran({ id: 'vet-solo', name_first: 'Uma', name_last: 'Unpaired' })],
    },
  ],
};


describe('Flight details roster — training preset (issue #212)', () => {
  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue(trainingDetails);
    api.getFlightAssignments.mockResolvedValue({
      veterans: [],
      guardians: [],
      counts: { veterans: 0, guardians: 0 },
    });
    api.getGuardian = jest.fn().mockResolvedValue({
      _id: 'grd-main',
      _rev: '3-rev',
      type: 'Guardian',
      name: { first: 'Gail', last: 'Main', middle: 'Marie' },
      address: {
        street: '1 Main',
        city: 'Milwaukee',
        state: 'WI',
        zip: '53202',
        county: 'Milwaukee',
        phone_day: '414-555-0100',
        phone_mbl: '414-327-5999',
      },
      flight: {
        id: 'flight-214',
        bus: 'Alpha1',
        training: 'Main',
        training_complete: false,
        training_notes: 'Passport later',
        waiver: true,
        training_see_doc: true,
      },
    });
    api.updateGuardian = jest.fn().mockResolvedValue({ ok: true });
    api.getFlightDetails.mockResolvedValue(trainingDetails);
  });

  async function openTrainingPreset(user) {
    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    await chooseViewPreset(user, 'Training');
  }

  test('selects Training Check-In Mode with session default and not-trained queue', async () => {
    const user = userEvent.setup();
    await openTrainingPreset(user);

    await waitFor(() => {
      expect(rosterControlParam('view')).toBe('training');
    });
    expect(viewButton('Training')).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByRole('listbox', { name: 'Training check-in queue' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Session' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Training notes' })).not.toBeInTheDocument();

    const queue = screen.getByRole('listbox', { name: 'Training check-in queue' });
    expect(within(queue).getByText('Gail Main')).toBeInTheDocument();
    expect(within(queue).queryByText('Wendy Web')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Missing waiver \(\d+\)/ }));
    expect(within(queue).getByText('Wendy Web')).toBeInTheDocument();
    expect(within(queue).queryByText('Gail Main')).not.toBeInTheDocument();
  });

  test('saves guardian training fields in one check-in without refetching the full flight', async () => {
    const user = userEvent.setup();
    await openTrainingPreset(user);
    const detailCallsBefore = api.getFlightDetails.mock.calls.length;

    const notes = screen.getByRole('textbox', { name: 'Training Notes' });
    await user.clear(notes);
    await user.type(notes, 'Passport after email');
    await user.click(screen.getByRole('button', { name: /Check in & Next/ }));

    await waitFor(() => {
      expect(api.updateGuardian).toHaveBeenCalledWith(
        'grd-main',
        expect.objectContaining({
          _rev: '3-rev',
          name: expect.objectContaining({ first: 'Gail', last: 'Main', middle: 'Marie' }),
          flight: expect.objectContaining({
            training: 'Main',
            training_notes: 'Passport after email',
            training_complete: false,
            waiver: true,
          }),
        })
      );
    });

    expect(api.getFlightDetails.mock.calls.length).toBe(detailCallsBefore);
    const payload = api.updateGuardian.mock.calls[0][1];
    expect(payload.flight.history).toBeUndefined();
    expect(payload.metadata).toBeUndefined();
    expect(payload.address.phone_mbl).toBe('414-327-5999');
  });

  test('replaces the training table with check-in controls instead of mail-call columns', async () => {
    const user = userEvent.setup();
    await openTrainingPreset(user);

    expect(screen.getByRole('progressbar', { name: 'Training progress' })).toBeInTheDocument();
    expect(screen.getByText(/trained · .* waivers · .* See Medical/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Training view filters' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Uma Unpaired' })).not.toBeInTheDocument();
  });
});


function flightDetails(pairs) {
  return {
    flight: {
      name: 'May 2026',
      completed: false,
      flight_date: '2026-05-01',
      capacity: 40,
    },
    stats: {
      flight: { Alpha: 2, Bravo: 2, None: 0 },
      tours: { Alpha: 2, Bravo: 2, None: 0 },
      buses: { Alpha1: 1, Bravo1: 1, Bravo2: 1, None: 1 },
    },
    pairs,
  };
}

describe('Flight details roster — plane filter and seat sort (issue #259)', () => {
  const multiPlanePairs = [
    {
      pairId: 'alpha-seat',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        veteran({
          id: 'vet-alpha',
          name_first: 'Al',
          name_last: 'Alpha',
          bus: 'Alpha1',
          seat: '4A',
        }),
        guardian({ id: 'grd-alpha', name_first: 'G', name_last: 'Alpha' }),
      ],
    },
    {
      pairId: 'bravo-seat',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        veteran({
          id: 'vet-bravo',
          name_first: 'Bea',
          name_last: 'Bravo',
          bus: 'Bravo1',
          seat: '4A',
        }),
        guardian({ id: 'grd-bravo', name_first: 'G', name_last: 'Bravo', bus: 'Bravo1' }),
      ],
    },
    {
      pairId: 'alpha-only-bus',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        veteran({
          id: 'vet-alpha2',
          name_first: 'Cy',
          name_last: 'Alpha',
          bus: 'Alpha2',
          seat: '1A',
        }),
      ],
    },
  ];

  const alphaOnlyPairs = [
    {
      pairId: 'solo-alpha',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        veteran({
          id: 'vet-solo',
          name_first: 'Solo',
          name_last: 'Alpha',
          bus: 'Alpha1',
          seat: '2A',
        }),
      ],
    },
  ];

  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlightAssignments.mockResolvedValue({
      counts: { veterans: 3, guardians: 2, remaining: 10 },
    });
  });

  test('shows Plane filter on multi-plane flights, filters roster, and persists setting', async () => {
    const user = userEvent.setup();
    api.getFlightDetails.mockResolvedValue(flightDetails(multiPlanePairs));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Al Alpha' })).toBeInTheDocument();
    const filters = await openRosterFilters(user);
    expect(within(filters).getByRole('combobox', { name: 'Plane' })).toBeInTheDocument();
    await user.click(within(filters).getByRole('combobox', { name: 'Plane' }));
    await user.click(await screen.findByRole('option', { name: 'Bravo' }));
    await closeRosterFilters(user);

    expect(screen.queryByRole('link', { name: 'Al Alpha' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bea Bravo' })).toBeInTheDocument();
    expect(screen.getByText('Showing 1 of 3 pairs')).toBeInTheDocument();

    await waitFor(() => {
      expect(rosterControlParam('plane')).toBe('Bravo');
    });
  });

  test('hides Plane filter when the flight has only one plane', async () => {
    const user = userEvent.setup();
    api.getFlightDetails.mockResolvedValue({
      ...flightDetails(alphaOnlyPairs),
      pairs: alphaOnlyPairs,
    });

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Solo Alpha' })).toBeInTheDocument();
    const filters = await openRosterFilters(user);
    expect(within(filters).queryByRole('combobox', { name: 'Plane' })).not.toBeInTheDocument();
    await closeRosterFilters(user);
  });

  test('sort by seat groups Alpha before Bravo when seat numbers match', async () => {
    const user = userEvent.setup();
    api.getFlightDetails.mockResolvedValue(flightDetails(multiPlanePairs));

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Al Alpha' })).toBeInTheDocument();

    await user.click(sortCombobox());
    await user.click(await screen.findByRole('option', { name: 'Seat' }));

    const links = screen.getAllByRole('link').map((node) => node.textContent);
    const rosterNames = links.filter((name) =>
      ['Al Alpha', 'Bea Bravo', 'Cy Alpha'].includes(name)
    );
    expect(rosterNames).toEqual(['Cy Alpha', 'Al Alpha', 'Bea Bravo']);
  });

  test('Reset filters clears the plane filter', async () => {
    const user = userEvent.setup();
    api.getFlightDetails.mockResolvedValue(flightDetails(multiPlanePairs));

    render(<FlightDetailsPageUnderTest Page={Page} />);
    expect(await screen.findByRole('link', { name: 'Al Alpha' })).toBeInTheDocument();

    await setPlaneFilter(user, 'Alpha');
    expect(screen.queryByRole('link', { name: 'Bea Bravo' })).not.toBeInTheDocument();

    await resetRosterFilters(user);

    expect(await screen.findByRole('link', { name: 'Bea Bravo' })).toBeInTheDocument();
    await waitFor(() => {
      expect(rosterControlParam('plane') ?? 'all').toBe('all');
    });
  });
});


const CREW_POSITIONS = ['Bus Captain', 'Tour Lead', 'Medical Team', 'PR', 'Fly Ahead', 'Photographer'];

describe('Flight details roster — crew filter (issue #240)', () => {
  function namedPair(id, veteranName, guardianName, position) {
    const people = [];
    if (veteranName) {
      const [first, last] = veteranName.split(' ');
      people.push(veteran({ id: `vet-${id}`, name_first: first, name_last: last }));
    }
    if (guardianName) {
      const [first, last] = guardianName.split(' ');
      people.push(
        guardian({
          id: `grd-${id}`,
          name_first: first,
          name_last: last,
          ...(position ? { crew: { crew_position: position, comms_username: 'radio1' } } : {}),
        })
      );
    }
    return {
      pairId: id,
      busMismatch: false,
      missingPairedPerson: false,
      people,
    };
  }

  beforeEach(() => {
    mockCan.mockImplementation(() => true);
    localStorage.clear();
    api.getFlightDetails.mockResolvedValue({
      flight: {
        name: 'May 2026',
        completed: false,
        flight_date: '2026-05-01',
        capacity: 40,
      },
      stats: { flight: {}, tours: {}, buses: {} },
      pairs: [
        namedPair('captain', 'Ann Alpha', 'Gina Alpha', 'Bus Captain'),
        namedPair('lead', 'Bob Beta', 'Glen Beta', 'Tour Lead'),
        namedPair('plain', 'Ned Plain', 'Dana Plain'),
        namedPair('solo', null, 'Casey Crew', 'Photographer'),
      ],
    });
    api.getFlightAssignments.mockResolvedValue({
      counts: { veterans: 3, guardians: 4, remaining: 10 },
    });
  });

  function busCombobox() {
    const matches = screen.getAllByRole('combobox').filter((element) => element.textContent.includes('All Buses'));
    expect(matches).toHaveLength(1);
    return matches[0];
  }

  test('lists All Passengers, Any crew, and each position immediately after the bus filter', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Ann Alpha' })).toBeInTheDocument();

    const filters = await openRosterFilters(user);
    await user.click(within(filters).getByRole('combobox', { name: 'Passengers' }));
    expect(screen.getByRole('option', { name: 'All Passengers' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Any crew' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await user.click(within(filters).getByRole('combobox', { name: 'Crew' }));
    CREW_POSITIONS.forEach((position) => {
      expect(screen.getByRole('option', { name: position })).toBeInTheDocument();
    });
    await closeRosterFilters(user);
  });

  test('filters the roster to any crew or one position and persists the choice', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Dana Plain' })).toBeInTheDocument();

    await setCrewFilter(user, 'Any crew');

    expect(screen.getByRole('link', { name: 'Gina Alpha' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Glen Beta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Casey Crew' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Dana Plain' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ned Plain' })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(rosterControlParam('crew')).toBe('any');
    });

    await setCrewFilter(user, 'Tour Lead');

    expect(screen.getByRole('link', { name: 'Glen Beta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bob Beta' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gina Alpha' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Casey Crew' })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(rosterControlParam('crew')).toBe('Tour Lead');
    });
  });

  test('hydrates the crew filter from storage so it survives a reload', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'sshf.flightRosterControls.v1.flight-214',
      JSON.stringify({
        version: 1,
        crewFilter: 'Photographer',
        nameFilter: '',
        statusFilter: 'all',
        busFilter: 'all',
        planeFilter: 'all',
        assignedCallerFilter: 'all',
        sortBy: 'name',
        noGuardianOnly: false,
        trainingTypeFilter: [],
        trainingGuardiansFocus: true,
        missingMailOnly: false,
      })
    );

    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Casey Crew' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gina Alpha' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Glen Beta' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Dana Plain' })).not.toBeInTheDocument();
    const filters = await openRosterFilters(user);
    expect(within(filters).getByRole('combobox', { name: 'Crew' })).toHaveTextContent('Photographer');
    await closeRosterFilters(user);
    expect(rosterControlParam('crew')).toBe('Photographer');
  });

  test('reset clears the crew filter', async () => {
    const user = userEvent.setup();
    render(<FlightDetailsPageUnderTest Page={Page} />);

    expect(await screen.findByRole('link', { name: 'Dana Plain' })).toBeInTheDocument();

    await setCrewFilter(user, 'Bus Captain');
    expect(screen.queryByRole('link', { name: 'Dana Plain' })).not.toBeInTheDocument();

    await resetRosterFilters(user);

    expect(await screen.findByRole('link', { name: 'Dana Plain' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Casey Crew' })).toBeInTheDocument();
    const filters = await openRosterFilters(user);
    expect(within(filters).getByRole('combobox', { name: 'Crew' })).toHaveTextContent('All crew positions');
    await closeRosterFilters(user);
    await waitFor(() => {
      expect(rosterControlParam('crew') ?? 'all').toBe('all');
    });
  });
});
