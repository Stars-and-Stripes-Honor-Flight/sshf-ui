import React from 'react';
import { Headset } from '@phosphor-icons/react/dist/ssr/Headset';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

import { ACTIVITY_PRESETS } from '../column-configs';
import { FlightDetailsGrid } from '../flight-details-grid';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href }) => <a href={href}>{children}</a>,
}));

jest.mock('@/lib/api', () => ({
  api: {
    getGuardian: jest.fn(),
    updateGuardian: jest.fn(),
    search: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

function buildPair({ veteranAssignedTo, guardianAssignedTo } = {}) {
  return {
    pairId: 'pair-1',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      {
        type: 'Veteran',
        id: 'vet-1',
        name_first: 'Daniel',
        name_last: 'Schneider',
        bus: 'Alpha4',
        seat: '09E',
        assigned_to: veteranAssignedTo,
        confirmed: true,
        medical_form: true,
        medical_level: 'Level 1',
        nofly: false,
        mail_call_received: true,
      },
      {
        type: 'Guardian',
        id: 'guard-1',
        name_first: 'Tracy',
        name_last: 'Stouffer',
        bus: 'Alpha4',
        seat: 'NF',
        assigned_to: guardianAssignedTo,
        confirmed: true,
        medical_form: true,
        training_complete: true,
        training: 'Complete',
        nofly: false,
      },
    ],
  };
}

describe('FlightDetailsGrid unpinned identifier column (#350)', () => {
  test('does not pin the Veteran/Guardian header on desktop', () => {
    const pair = buildPair();
    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    const nameHeader = screen.getByRole('columnheader', { name: 'Veteran/Guardian' });
    expect(nameHeader).not.toHaveAttribute('data-pinned', 'true');
  });
});

describe('FlightDetailsGrid accessible names', () => {
  test('names the veteran bus select and the status icons', () => {
    render(
      <FlightDetailsGrid
        pairs={[buildPair()]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.getByRole('button', { name: 'Bus for Daniel Schneider: Alpha Green' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Veteran' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Guardian' })).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Confirmed' })).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'Flying' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'No Fly: No - Can fly' })).toBeInTheDocument();
  });
});

describe('FlightDetailsGrid readOnly', () => {
  test('disables roster edits and hides Add Guardian', () => {
    const pair = buildPair();
    pair.people = pair.people.filter((person) => person.type === 'Veteran');

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        readOnly
      />
    );

    expect(screen.getByText('09E')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Seat for Daniel Schneider/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('keeps memoized selects mounted when a read-only row re-renders', () => {
    const pair = {
      pairId: 'pair-stable',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        {
          type: 'Veteran',
          id: 'vet-1',
          name_first: 'Vic',
          name_last: 'Veteran',
          bus: 'Alpha4',
          seat: '09E',
          apparel_shirt_size: 'L',
          apparel_jacket_size: 'M',
          apparel_notes: 'Tall',
          confirmed: true,
          nofly: false,
        },
      ],
    };
    const props = {
      pairs: [pair],
      onUpdate: jest.fn(),
      nameFilter: '',
      statusFilter: 'all',
      busFilter: 'all',
      flightId: 'flight-1',
      flightName: 'Test Flight',
      readOnly: true,
    };

    const { rerender } = render(<FlightDetailsGrid {...props} activityPreset={ACTIVITY_PRESETS.OPS} />);

    expect(screen.getByText('09E')).toBeInTheDocument();
    expect(screen.getByText('Alpha Green')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Bus for Vic Veteran' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Seat for Vic Veteran/ })).not.toBeInTheDocument();

    rerender(<FlightDetailsGrid {...props} nameFilter="vic" activityPreset={ACTIVITY_PRESETS.OPS} />);

    expect(screen.getByText('09E')).toBeInTheDocument();
    expect(screen.getByText('Alpha Green')).toBeInTheDocument();

    rerender(<FlightDetailsGrid {...props} nameFilter="vic" activityPreset={ACTIVITY_PRESETS.APPAREL} />);

    expect(screen.getByText('L')).toBeInTheDocument();
    expect(screen.getByText('M')).toBeInTheDocument();
    expect(screen.getByText('Tall')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Shirt size' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Jacket size' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Apparel notes' })).not.toBeInTheDocument();

    rerender(<FlightDetailsGrid {...props} nameFilter="veteran" activityPreset={ACTIVITY_PRESETS.APPAREL} />);

    expect(screen.getByText('L')).toBeInTheDocument();
    expect(screen.getByText('M')).toBeInTheDocument();
    expect(screen.getByText('Tall')).toBeInTheDocument();
  });
});

describe('FlightDetailsGrid - assigned_to display', () => {
  const callerGridProps = { activityPreset: ACTIVITY_PRESETS.CALLER };

  test('shows flat assigned_to from flight detail API on veteran and guardian rows', () => {
    render(
      <FlightDetailsGrid
        pairs={[buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' })]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...callerGridProps}
      />
    );

    expect(screen.getByRole('button', { name: 'Assigned to for Daniel Schneider: Karyn' })).toBeInTheDocument();
    expect(screen.getByText('Karyn', { selector: '.MuiChip-label' })).toBeInTheDocument();
  });

  test('falls back to nested call.assigned_to when flat field is absent', () => {
    const pair = buildPair({});
    pair.people[0].call = { assigned_to: 'Jim K' };
    pair.people[1].call = { assigned_to: 'Jim K' };

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...callerGridProps}
      />
    );

    expect(screen.getByRole('button', { name: 'Assigned to for Daniel Schneider: Jim K' })).toBeInTheDocument();
    expect(screen.getByText('Jim K', { selector: '.MuiChip-label' })).toBeInTheDocument();
  });

  test('shows sync control when veteran and guardian assigned_to values differ', () => {
    render(
      <FlightDetailsGrid
        pairs={[buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Other' })]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...callerGridProps}
      />
    );

    expect(screen.getByRole('button', { name: /sync/i })).toBeInTheDocument();
  });

  test('renders editable seat fields for veteran and guardian (issue #158)', () => {
    render(
      <FlightDetailsGrid
        pairs={[buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' })]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.getByRole('button', { name: 'Seat for Daniel Schneider: 09E' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seat for Tracy Stouffer: NF' })).toBeInTheDocument();
  });

  test('updates guardian seat independently via onUpdate (issue #158)', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);

    render(
      <FlightDetailsGrid
        pairs={[buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' })]}
        onUpdate={onUpdate}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    await user.click(screen.getByRole('button', { name: 'Seat for Tracy Stouffer: NF' }));
    const guardianSeatInput = screen.getByRole('textbox', { name: 'Guardian seat assignment' });
    await user.clear(guardianSeatInput);
    await user.type(guardianSeatInput, '25B');
    await user.tab();

    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', {
      flight: { seat: '25B' },
    });
  });

  test('writes nested call.assigned_to when veteran assignment is edited', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);

    render(
      <FlightDetailsGrid
        pairs={[buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' })]}
        onUpdate={onUpdate}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...callerGridProps}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Assigned to for Daniel Schneider: Karyn' }));
    const input = screen.getByDisplayValue('Karyn');
    await user.clear(input);
    await user.type(input, 'New Caller');
    await user.tab();

    expect(onUpdate).toHaveBeenNthCalledWith(
      1,
      'vet-1',
      'Veteran',
      { call: { assigned_to: 'New Caller' } },
      { refresh: false }
    );
    expect(onUpdate).toHaveBeenNthCalledWith(
      2,
      'guard-1',
      'Guardian',
      { call: { assigned_to: 'New Caller' } },
      { refresh: true }
    );
    expect(onUpdate).toHaveBeenCalledTimes(2);
  });

  test('asks for one refresh when a veteran bus change also updates the guardian', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);

    render(
      <FlightDetailsGrid
        pairs={[buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' })]}
        onUpdate={onUpdate}
        flightName="Test Flight"
      />
    );

    await user.click(screen.getByRole('button', { name: 'Bus for Daniel Schneider: Alpha Green' }));
    await user.click(screen.getByRole('option', { name: 'Alpha1' }));

    expect(onUpdate).toHaveBeenNthCalledWith(
      1,
      'vet-1',
      'Veteran',
      { flight: { bus: 'Alpha1' } },
      { refresh: false }
    );
    expect(onUpdate).toHaveBeenNthCalledWith(
      2,
      'guard-1',
      'Guardian',
      { flight: { bus: 'Alpha1' } },
      { refresh: true }
    );
    expect(onUpdate).toHaveBeenCalledTimes(2);
    expect(toast.success).toHaveBeenCalledWith('Bus updated for both veteran and guardian');
  });
});

function buildCallerGroupPair({
  pairId,
  veteranId,
  guardianId,
  veteranFirst,
  veteranLast,
  guardianFirst,
  guardianLast,
  group,
} = {}) {
  return {
    pairId: pairId ?? 'pair-caller-group',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      {
        type: 'Veteran',
        id: veteranId ?? 'vet-ann',
        name_first: veteranFirst ?? 'Ann',
        name_last: veteranLast ?? 'Alpha',
        bus: 'Alpha4',
        seat: '09E',
        assigned_to: 'Sam Caller',
        confirmed: true,
        phone_mbl: '555-010-0100',
        fm_number: '12',
        group,
        medical_form: true,
        medical_level: 'Level 1',
        nofly: false,
      },
      {
        type: 'Guardian',
        id: guardianId ?? 'guard-gina',
        name_first: guardianFirst ?? 'Gina',
        name_last: guardianLast ?? 'Alpha',
        bus: 'Alpha4',
        seat: 'NF',
        assigned_to: 'Sam Caller',
        confirmed: true,
        phone_mbl: '555-010-0101',
        fm_number: '13',
        group: 'Ignored Guardian Group',
        medical_form: true,
        training_complete: true,
        training: 'Complete',
        nofly: false,
      },
    ],
  };
}

function renderCallerGrid(pairs) {
  render(
    <FlightDetailsGrid
      pairs={pairs}
      onUpdate={jest.fn()}
      nameFilter=""
      statusFilter="all"
      busFilter="all"
      flightId="flight-1"
      flightName="Test Flight"
      activityPreset={ACTIVITY_PRESETS.CALLER}
    />
  );
}

function callerHeaderLabels() {
  return screen
    .getAllByRole('columnheader')
    .map((cell) => cell.textContent.trim())
    .filter(Boolean);
}

describe('FlightDetailsGrid - caller flight group column (issue #473)', () => {
  test('shows Caller headers in order with Group between Phone and FM #', () => {
    renderCallerGrid([buildCallerGroupPair({ group: 'Alpha' })]);

    expect(callerHeaderLabels()).toEqual([
      'Veteran/Guardian',
      'Assigned to',
      'Confirmed',
      'Phone',
      'Group',
      'FM #',
    ]);
  });

  test('shows a veteran flight group, an em dash when the veteran has no group, and an em dash on the guardian row', () => {
    const withGroup = buildCallerGroupPair({
      pairId: 'pair-with-group',
      veteranId: 'vet-ann',
      guardianId: 'guard-gina',
      group: '  Alpha Flight  ',
    });
    const withoutGroup = buildCallerGroupPair({
      pairId: 'pair-without-group',
      veteranId: 'vet-ben',
      guardianId: 'guard-glen',
      veteranFirst: 'Ben',
      veteranLast: 'Bravo',
      guardianFirst: 'Glen',
      guardianLast: 'Bravo',
      group: ' ',
    });

    renderCallerGrid([withGroup, withoutGroup]);

    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent.trim());
    const groupIndex = headers.indexOf('Group');
    expect(groupIndex).toBeGreaterThan(-1);

    const annRow = screen.getByRole('link', { name: 'Ann Alpha' }).closest('tr');
    const ginaRow = screen.getByRole('link', { name: 'Gina Alpha' }).closest('tr');
    const benRow = screen.getByRole('link', { name: 'Ben Bravo' }).closest('tr');

    expect(within(annRow).getAllByRole('cell')[groupIndex]).toHaveTextContent('Alpha Flight');
    expect(within(benRow).getAllByRole('cell')[groupIndex]).toHaveTextContent('—');
    expect(within(ginaRow).getAllByRole('cell')[groupIndex]).toHaveTextContent('—');
  });

  test('renders the Caller Group cell as read-only with no textbox or combobox', () => {
    renderCallerGrid([buildCallerGroupPair({ group: 'Alpha' })]);

    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent.trim());
    const groupIndex = headers.indexOf('Group');
    expect(groupIndex).toBeGreaterThan(-1);

    const veteranRow = screen.getByRole('link', { name: 'Ann Alpha' }).closest('tr');
    const guardianRow = screen.getByRole('link', { name: 'Gina Alpha' }).closest('tr');
    const veteranGroupCell = within(veteranRow).getAllByRole('cell')[groupIndex];
    const guardianGroupCell = within(guardianRow).getAllByRole('cell')[groupIndex];

    expect(within(veteranGroupCell).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(veteranGroupCell).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(guardianGroupCell).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(guardianGroupCell).queryByRole('combobox')).not.toBeInTheDocument();
  });
});

describe('FlightDetailsGrid - ops flight group column (issue #165)', () => {
  test('shows veteran flight group on ops preset and em dash on guardian row', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.people[0].group = '  Alpha Flight  ';

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        activityPreset={ACTIVITY_PRESETS.OPS}
      />
    );

    expect(screen.getByText('Alpha Flight')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Group' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Crew' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Flt Grp / Med Exp' })).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('Karyn')).not.toBeInTheDocument();
    const dashes = screen.getAllByText('—');
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });
});

describe('FlightDetailsGrid - Med Lvl column (issue #264)', () => {
  test('shows veteran bracket and guardian letter immediately left of Status', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.people[0].med_limits = '[2/3] Uses walker';
    pair.people[0].group = 'Alpha';
    pair.people[1].medical_level = 'B';

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        activityPreset={ACTIVITY_PRESETS.OPS}
      />
    );

    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent.trim());
    expect(headers.filter(Boolean)).toEqual([
      'Veteran/Guardian',
      'Seat',
      'Bus',
      'Group',
      'Crew',
      'Med Lvl',
      'Readiness',
    ]);

    const medLvlIndex = headers.indexOf('Med Lvl');
    const veteranRow = screen.getByRole('link', { name: 'Daniel Schneider' }).closest('tr');
    const veteranCells = within(veteranRow).getAllByRole('cell');
    expect(veteranCells[medLvlIndex]).toHaveTextContent('[2/3]');
    expect(veteranCells[medLvlIndex]).not.toHaveTextContent('Uses walker');

    const guardianRow = screen.getByRole('link', { name: 'Tracy Stouffer' }).closest('tr');
    const guardianCells = within(guardianRow).getAllByRole('cell');
    expect(guardianCells[medLvlIndex]).toHaveTextContent('B');
  });

  test('keeps the full med limits text in the row expansion', async () => {
    const user = userEvent.setup();
    const pair = buildPair();
    pair.people[0].med_limits = '[2/3] Uses walker';

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        activityPreset={ACTIVITY_PRESETS.OPS}
      />
    );

    await user.click(screen.getByRole('button', { name: 'expand row' }));
    expect(screen.getByText('[2/3] Uses walker')).toBeInTheDocument();
  });
});

describe('FlightDetailsGrid - issue #141: Readiness with validation issues', () => {
  test('never shows OK status chip when pair has bus mismatch', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = true;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Bus mismatch')).toBeInTheDocument();
  });

  test('never shows OK status chip when pair has missing paired person', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.missingPairedPerson = true;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Missing Person')).toBeInTheDocument();
  });

  test('never shows OK when veteran not confirmed', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = false;
    pair.missingPairedPerson = false;
    pair.people[0].confirmed = false;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Vet Not Confirmed')).toBeInTheDocument();
  });

  test('never shows OK when veteran missing medical form', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = false;
    pair.missingPairedPerson = false;
    pair.people[0].medical_form = false;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Vet Medical Form')).toBeInTheDocument();
  });

  test('never shows OK when veteran missing medical level', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = false;
    pair.missingPairedPerson = false;
    pair.people[0].medical_level = '';

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Vet Medical Level')).toBeInTheDocument();
  });

  test('never shows OK when veteran has no bus', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = false;
    pair.missingPairedPerson = false;
    pair.people[0].bus = 'None';

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Vet No Bus')).toBeInTheDocument();
  });

  test('never shows OK when guardian not confirmed', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = false;
    pair.missingPairedPerson = false;
    pair.people[1].confirmed = false;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Grd Not Confirmed')).toBeInTheDocument();
  });

  test('never shows OK when guardian training incomplete', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = false;
    pair.missingPairedPerson = false;
    pair.people[1].training_complete = false;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Grd Training')).toBeInTheDocument();
  });

  test('shows No Guardian instead of OK when the veteran has no guardian pairing', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.people = [pair.people[0]];

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Needs guardian')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add guardian/i })).toBeInTheDocument();
  });

  test('keeps OK when the guardian is no-fly but still paired', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.people[1].nofly = true;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.getByText('Ready')).toBeInTheDocument();
    expect(screen.queryByText('Needs guardian')).not.toBeInTheDocument();
  });

  test('shows OK status only when pair has no validation issues', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = false;
    pair.missingPairedPerson = false;
    pair.people[0].confirmed = true;
    pair.people[0].medical_form = true;
    pair.people[0].medical_level = 'Level 1';
    pair.people[0].bus = 'Alpha4';
    pair.people[1].confirmed = true;
    pair.people[1].medical_form = true;
    pair.people[1].training_complete = true;
    pair.people[1].training = 'Complete';
    pair.people[1].bus = 'Alpha4';

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.getByText('Ready')).toBeInTheDocument();
    expect(screen.queryByText('Bus mismatch')).not.toBeInTheDocument();
    expect(screen.queryByText('Missing Person')).not.toBeInTheDocument();
  });

  test('shows multiple issue chips when pair has multiple validation issues', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.busMismatch = true;
    pair.missingPairedPerson = true;
    pair.people[0].confirmed = false;
    pair.people[1].training_complete = false;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    expect(screen.queryByText('Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Bus mismatch')).toBeInTheDocument();
    expect(screen.getByText('Missing Person')).toBeInTheDocument();
    expect(screen.getByText('Vet Not Confirmed')).toBeInTheDocument();
    expect(screen.getByText('Grd Training')).toBeInTheDocument();
  });
});

function buildTrainingPair() {
  return {
    pairId: 'train-1',
    busMismatch: false,
    missingPairedPerson: false,
    people: [
      {
        type: 'Veteran',
        id: 'vet-1',
        name_first: 'Daniel',
        name_last: 'Schneider',
        name_middle: 'Thomas',
        phone_mbl: '414-111-0000',
        birth_date: '1945-01-02',
        bus: 'Alpha4',
        confirmed: true,
        nofly: false,
      },
      {
        type: 'Guardian',
        id: 'guard-1',
        name_first: 'Tracy',
        name_last: 'Stouffer',
        name_middle: 'Marie',
        phone_mbl: '414-327-5999',
        birth_date: '1969-05-07',
        training: 'Web',
        training_complete: true,
        flight_training_notes: 'Virtual training',
        flight_waiver: true,
        flight_training_see_doc: false,
        bus: 'Alpha4',
        confirmed: true,
        nofly: false,
      },
    ],
  };
}

describe('FlightDetailsGrid - training preset (issue #212)', () => {
  const trainingProps = {
    activityPreset: ACTIVITY_PRESETS.TRAINING,
    guardiansFocus: false,
  };

  function renderTraining(pairs, extra = {}) {
    const onUpdate = extra.onUpdate || jest.fn().mockResolvedValue(undefined);
    render(
      <FlightDetailsGrid
        pairs={pairs}
        onUpdate={onUpdate}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...trainingProps}
        {...extra}
      />
    );
    return { onUpdate };
  }

  test('renders the training columns and keeps gender, mail, and bus out of the layout', () => {
    renderTraining([buildTrainingPair()]);

    expect(screen.getByRole('columnheader', { name: 'Veteran/Guardian' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Middle' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Mobile' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'DOB' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Mail Rcvd / Training' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Mail Adopt / Training Notes' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Training' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Training notes' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Waivers' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'See Medical' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Seat' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Gender' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Bus' })).not.toBeInTheDocument();
  });

  test('shows guardian training controls and editable mail call checkboxes on the veteran row', () => {
    renderTraining([buildTrainingPair()]);

    const veteranRow = screen.getByRole('link', { name: 'Daniel Schneider' }).closest('tr');
    const guardianRow = screen.getByRole('link', { name: 'Tracy Stouffer' }).closest('tr');

    expect(within(veteranRow).getByRole('button', { name: 'Middle name for Daniel Schneider: Thomas' })).toBeInTheDocument();
    expect(within(veteranRow).getByRole('button', { name: 'Mobile phone for Daniel Schneider: 414-111-0000' })).toBeInTheDocument();
    expect(within(veteranRow).getByText('01/02/1945')).toBeInTheDocument();
    expect(within(veteranRow).getByRole('checkbox', { name: 'Mail call received' })).toBeEnabled();
    expect(within(veteranRow).getByRole('checkbox', { name: 'Mail call received' })).not.toBeChecked();
    expect(within(veteranRow).getByRole('checkbox', { name: 'Mail call adoption' })).toBeEnabled();
    expect(within(veteranRow).getByRole('checkbox', { name: 'Mail call adoption' })).not.toBeChecked();
    expect(within(veteranRow).queryByRole('checkbox', { name: 'Training complete' })).not.toBeInTheDocument();
    expect(within(veteranRow).queryByRole('textbox', { name: 'Training notes' })).not.toBeInTheDocument();

    expect(within(guardianRow).getByText('Web')).toBeInTheDocument();
    expect(within(guardianRow).getByText('05/07/1969')).toBeInTheDocument();
    expect(within(guardianRow).getByRole('checkbox', { name: 'Training complete' })).toBeEnabled();
    expect(within(guardianRow).getByRole('checkbox', { name: 'Training complete' })).toBeChecked();
    expect(within(guardianRow).getByRole('button', { name: 'Training notes for Tracy Stouffer: Virtual training' })).toBeInTheDocument();
    expect(within(guardianRow).getByRole('checkbox', { name: 'Waiver' })).toBeEnabled();
    expect(within(guardianRow).getByRole('checkbox', { name: 'Waiver' })).toBeChecked();
    expect(within(guardianRow).getByRole('checkbox', { name: 'See medical' })).toBeEnabled();
    expect(within(guardianRow).getByRole('checkbox', { name: 'See medical' })).not.toBeChecked();
  });

  test('persists middle name, mobile, training complete, and training notes', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTraining([buildTrainingPair()]);

    const guardianRow = screen.getByRole('link', { name: 'Tracy Stouffer' }).closest('tr');
    await user.click(within(guardianRow).getByRole('button', { name: 'Middle name for Tracy Stouffer: Marie' }));
    const middle = within(guardianRow).getByRole('textbox', { name: 'Middle name' });
    await user.clear(middle);
    await user.type(middle, 'Renee');
    await user.tab();

    const veteranRow = screen.getByRole('link', { name: 'Daniel Schneider' }).closest('tr');
    await user.click(within(veteranRow).getByRole('button', { name: 'Mobile phone for Daniel Schneider: 414-111-0000' }));
    const mobile = within(veteranRow).getByRole('textbox', { name: 'Mobile phone' });
    await user.clear(mobile);
    await user.type(mobile, '414-507-0565');
    await user.tab();

    await user.click(within(guardianRow).getByRole('checkbox', { name: 'Training complete' }));

    await user.click(within(guardianRow).getByRole('button', { name: 'Training notes for Tracy Stouffer: Virtual training' }));
    const notes = within(guardianRow).getByRole('textbox', { name: 'Training notes' });
    await user.clear(notes);
    await user.type(notes, 'Lives in MN');
    await user.tab();

    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', { name: { middle: 'Renee' } });
    expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { address: { phone_mbl: '414-507-0565' } });
    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', { flight: { training_complete: false } });
    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', {
      flight: { training_notes: 'Lives in MN' },
    });
  });

  test('guardians focus hides a paired veteran row and keeps a veteran with no guardian', () => {
    const unpaired = {
      pairId: 'solo',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        {
          type: 'Veteran',
          id: 'vet-solo',
          name_first: 'Uma',
          name_last: 'Unpaired',
          confirmed: true,
          nofly: false,
        },
      ],
    };

    renderTraining([buildTrainingPair(), unpaired], { guardiansFocus: true });

    expect(screen.queryByRole('link', { name: 'Daniel Schneider' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tracy Stouffer' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Uma Unpaired' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Guardian' })).toBeInTheDocument();
  });

  test('keeps Training headers while guardians focus hides paired veterans', () => {
    renderTraining([buildTrainingPair()], { guardiansFocus: true });

    expect(screen.getByRole('columnheader', { name: 'Training' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Training notes' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Mail Rcvd / Training' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Mail Adopt / Training Notes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Daniel Schneider' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tracy Stouffer' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Training complete' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Training notes for Tracy Stouffer: Virtual training' })).toBeInTheDocument();
  });

  test('persists waiver, see doc, and mail call flags through onUpdate', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTraining([buildTrainingPair()]);

    const veteranRow = screen.getByRole('link', { name: 'Daniel Schneider' }).closest('tr');
    await user.click(within(veteranRow).getByRole('checkbox', { name: 'Mail call received' }));
    await user.click(within(veteranRow).getByRole('checkbox', { name: 'Mail call adoption' }));

    const guardianRow = screen.getByRole('link', { name: 'Tracy Stouffer' }).closest('tr');
    await user.click(within(guardianRow).getByRole('checkbox', { name: 'Waiver' }));
    await user.click(within(guardianRow).getByRole('checkbox', { name: 'See medical' }));

    expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { mail_call_received: true });
    expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { mail_call_adopt: true });
    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', { flight_waiver: false });
    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', { flight_training_see_doc: true });
  });

  test('renders checked and unchecked editable mail call checkboxes for veterans', async () => {
    const receivedOn = buildTrainingPair();
    receivedOn.people[0].mail_call_received = true;
    receivedOn.people[0].mail_call_adopt = false;

    const adoptOn = buildTrainingPair();
    adoptOn.pairId = 'train-2';
    adoptOn.people[0] = {
      ...adoptOn.people[0],
      id: 'vet-2',
      name_first: 'Helen',
      name_last: 'Holt',
      mail_call_received: false,
      mail_call_adopt: true,
    };
    adoptOn.people[1] = {
      ...adoptOn.people[1],
      id: 'guard-2',
      name_first: 'Gina',
      name_last: 'Holt',
    };

    const { onUpdate } = renderTraining([receivedOn, adoptOn]);

    const danielRow = screen.getByRole('link', { name: 'Daniel Schneider' }).closest('tr');
    const received = within(danielRow).getByRole('checkbox', { name: 'Mail call received' });
    const adopt = within(danielRow).getByRole('checkbox', { name: 'Mail call adoption' });
    expect(received).toBeChecked();
    expect(received).toBeEnabled();
    expect(adopt).not.toBeChecked();
    expect(adopt).toBeEnabled();
    expect(received.closest('td')).toHaveTextContent('');
    expect(adopt.closest('td')).toHaveTextContent('');

    const helenRow = screen.getByRole('link', { name: 'Helen Holt' }).closest('tr');
    expect(within(helenRow).getByRole('checkbox', { name: 'Mail call received' })).not.toBeChecked();
    expect(within(helenRow).getByRole('checkbox', { name: 'Mail call received' })).toBeEnabled();
    expect(within(helenRow).getByRole('checkbox', { name: 'Mail call adoption' })).toBeChecked();
    expect(within(helenRow).getByRole('checkbox', { name: 'Mail call adoption' })).toBeEnabled();

    const guardianRow = screen.getByRole('link', { name: 'Tracy Stouffer' }).closest('tr');
    expect(within(guardianRow).getByText('Web')).toBeInTheDocument();
    expect(within(guardianRow).getByRole('checkbox', { name: 'Training complete' })).toBeEnabled();
    expect(within(guardianRow).getByRole('checkbox', { name: 'Training complete' })).toBeChecked();
    expect(within(guardianRow).getByRole('button', { name: 'Training notes for Tracy Stouffer: Virtual training' })).toBeInTheDocument();
    expect(within(guardianRow).queryByRole('checkbox', { name: 'Mail call received' })).not.toBeInTheDocument();
    expect(within(guardianRow).queryByRole('checkbox', { name: 'Mail call adoption' })).not.toBeInTheDocument();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  test('disables training layout checkboxes when readOnly', () => {
    render(
      <FlightDetailsGrid
        pairs={[buildTrainingPair()]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        readOnly
        {...trainingProps}
      />
    );

    expect(screen.getByRole('checkbox', { name: 'Mail call received' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Mail call adoption' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Training complete' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Waiver' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'See medical' })).toBeDisabled();
  });
});

describe('FlightDetailsGrid - confirmed icon display (issue #194)', () => {
  test('shows not confirmed icon when confirmed is false', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.people[0].confirmed = false;
    pair.people[1].confirmed = false;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    const notConfirmedIcons = screen.getAllByLabelText('Not Confirmed - Needs to be called');
    expect(notConfirmedIcons.length).toBe(2);
    expect(screen.queryByLabelText('Confirmed')).not.toBeInTheDocument();
  });

  test('shows not confirmed icon when confirmed is undefined', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    delete pair.people[0].confirmed;
    delete pair.people[1].confirmed;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    const notConfirmedIcons = screen.getAllByLabelText('Not Confirmed - Needs to be called');
    expect(notConfirmedIcons.length).toBe(2);
    expect(screen.queryByLabelText('Confirmed')).not.toBeInTheDocument();
  });

  test('shows confirmed icon when confirmed is true', () => {
    const pair = buildPair({ veteranAssignedTo: 'Karyn', guardianAssignedTo: 'Karyn' });
    pair.people[0].confirmed = true;
    pair.people[1].confirmed = true;

    render(
      <FlightDetailsGrid
        pairs={[pair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    const confirmedIcons = screen.getAllByLabelText('Confirmed');
    expect(confirmedIcons.length).toBe(2);
    expect(screen.queryByLabelText('Not Confirmed - Needs to be called')).not.toBeInTheDocument();
  });
});

describe('FlightDetailsGrid - add guardian pairings', () => {
  async function selectGuardianInDialog(user, lastName = 'Quinn') {
    api.search.mockResolvedValue({
      rows: [
        {
          id: 'guard-99',
          value: {
            id: 'guard-99',
            type: 'Guardian',
            name_first: 'Casey',
            name_last: lastName,
            status: 'Active',
          },
        },
      ],
    });

    await user.type(screen.getByPlaceholderText('Search by guardian last name...'), lastName);
    jest.advanceTimersByTime(300);
    await waitFor(() => expect(api.search).toHaveBeenCalled());
    const guardianRow = await screen.findByText(lastName, { exact: false });
    const listItem = guardianRow.closest('li');
    await user.click(within(listItem).getByRole('checkbox'));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Select Guardian' })).toBeEnabled();
    });
    await user.click(screen.getByRole('button', { name: 'Select Guardian' }));
  }

  function renderUnpairedVeteran() {
    const onPairingComplete = jest.fn().mockResolvedValue(undefined);
    render(
      <FlightDetailsGrid
        pairs={[
          {
            pairId: 'pair-new',
            busMismatch: false,
            missingPairedPerson: false,
            people: [
              {
                type: 'Veteran',
                id: 'vet-3',
                name_first: 'Daniel',
                name_last: 'Schneider',
                confirmed: true,
                nofly: false,
              },
            ],
          },
        ]}
        onUpdate={jest.fn()}
        onPairingComplete={onPairingComplete}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Spring Mission"
      />
    );
    return { onPairingComplete };
  }

  beforeEach(() => {
    jest.useFakeTimers();
    api.getGuardian.mockReset();
    api.updateGuardian.mockReset();
    api.search.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('keeps existing veteran pairings and adds the roster veteran in the PUT body', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const fullGuardian = {
      _id: 'guard-99',
      _rev: '4-rev',
      veteran: {
        pref_notes: 'morning',
        pairings: [
          { id: 'vet-1', name: 'Ada Lovelace' },
          { id: 'vet-2', name: 'Grace Hopper' },
        ],
      },
      flight: { status: 'Active', id: 'Earlier Flight', bus: 'Alpha1' },
    };
    api.getGuardian.mockResolvedValue(fullGuardian);
    api.updateGuardian.mockResolvedValue({ ok: true });

    const { onPairingComplete } = renderUnpairedVeteran();

    await user.click(screen.getByRole('button', { name: 'Add Guardian' }));
    await selectGuardianInDialog(user);

    expect(api.getGuardian).toHaveBeenCalledWith('guard-99');
    expect(api.updateGuardian).toHaveBeenCalledTimes(1);

    const [guardianId, payload] = api.updateGuardian.mock.calls[0];
    expect(guardianId).toBe('guard-99');
    expect(payload.veteran.pairings.map((pairing) => pairing.id)).toEqual(['vet-1', 'vet-2', 'vet-3']);
    expect(payload.veteran.pairings).toEqual([
      { id: 'vet-1', name: 'Ada Lovelace' },
      { id: 'vet-2', name: 'Grace Hopper' },
      { id: 'vet-3', name: 'Daniel Schneider' },
    ]);
    expect(payload.veteran.pref_notes).toBe('morning');
    expect(payload._id).toBe('guard-99');
    expect(payload._rev).toBe('4-rev');
    expect(payload.flight).toEqual({
      status: 'Active',
      id: 'Spring Mission',
      bus: 'Alpha1',
    });
    expect(onPairingComplete).toHaveBeenCalled();
  });

  test('does not duplicate a veteran already listed in the guardian pairings', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    api.getGuardian.mockResolvedValue({
      _id: 'guard-99',
      _rev: '5-rev',
      veteran: {
        pairings: [
          { id: 'vet-1', name: 'Ada Lovelace' },
          { id: 'vet-3', name: 'Daniel Schneider' },
        ],
      },
      flight: { status: 'Active', bus: 'Bravo2' },
    });
    api.updateGuardian.mockResolvedValue({ ok: true });

    renderUnpairedVeteran();

    await user.click(screen.getByRole('button', { name: 'Add Guardian' }));
    await selectGuardianInDialog(user);

    const payload = api.updateGuardian.mock.calls[0][1];
    expect(payload.veteran.pairings.map((pairing) => pairing.id)).toEqual(['vet-1', 'vet-3']);
    expect(payload.flight.id).toBe('Spring Mission');
    expect(payload.flight.bus).toBe('Bravo2');
  });
});

describe('FlightDetailsGrid - apparel preset (issue #275)', () => {
  const apparelProps = { activityPreset: ACTIVITY_PRESETS.APPAREL };

  function buildApparelPair() {
    return {
      pairId: 'apparel-pair',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        {
          type: 'Veteran',
          id: 'vet-1',
          name_first: 'Vic',
          name_last: 'Veteran',
          shirt: 'XL',
          apparel_shirt_size: 'L',
          apparel_jacket_size: 'L',
          apparel_notes: 'Tall sizes',
          bus: 'Alpha4',
          confirmed: true,
          nofly: false,
        },
        {
          type: 'Guardian',
          id: 'guard-1',
          name_first: 'Gina',
          name_last: 'Guardian',
          apparel_shirt_size: 'M',
          apparel_jacket_size: 'M',
          apparel_notes: 'Exchange',
          bus: 'Alpha4',
          confirmed: true,
          nofly: false,
        },
      ],
    };
  }

  test('persists apparel shirt and jacket sizes via onUpdate', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    render(
      <FlightDetailsGrid
        pairs={[buildApparelPair()]}
        onUpdate={onUpdate}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...apparelProps}
      />
    );

    const veteranRow = screen.getByRole('link', { name: 'Vic Veteran' }).closest('tr');
    await user.click(within(veteranRow).getByRole('button', { name: 'Shirt size for Vic Veteran: L' }));
    await user.click(await screen.findByRole('option', { name: 'M' }));

    const guardianRow = screen.getByRole('link', { name: 'Gina Guardian' }).closest('tr');
    await user.click(within(guardianRow).getByRole('button', { name: 'Jacket size for Gina Guardian: M' }));
    await user.click(await screen.findByRole('option', { name: 'L' }));

    expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { apparel_shirt_size: 'M' });
    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', { apparel_jacket_size: 'L' });
  });

  test('persists None for apparel shirt and jacket sizes via onUpdate', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    render(
      <FlightDetailsGrid
        pairs={[buildApparelPair()]}
        onUpdate={onUpdate}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...apparelProps}
      />
    );

    const veteranRow = screen.getByRole('link', { name: 'Vic Veteran' }).closest('tr');
    await user.click(within(veteranRow).getByRole('button', { name: 'Shirt size for Vic Veteran: L' }));
    await user.click(await screen.findByRole('option', { name: 'None' }));

    const guardianRow = screen.getByRole('link', { name: 'Gina Guardian' }).closest('tr');
    await user.click(within(guardianRow).getByRole('button', { name: 'Jacket size for Gina Guardian: M' }));
    await user.click(await screen.findByRole('option', { name: 'None' }));

    expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { apparel_shirt_size: 'None' });
    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', { apparel_jacket_size: 'None' });
  });

  test('persists apparel notes for veteran and guardian via onUpdate', async () => {
    const user = userEvent.setup();
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    render(
      <FlightDetailsGrid
        pairs={[buildApparelPair()]}
        onUpdate={onUpdate}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...apparelProps}
      />
    );

    const veteranRow = screen.getByRole('link', { name: 'Vic Veteran' }).closest('tr');
    await user.click(within(veteranRow).getByRole('button', { name: 'Apparel notes for Vic Veteran: Tall sizes' }));
    const veteranNotes = within(veteranRow).getByRole('textbox', { name: 'Apparel notes' });
    await user.clear(veteranNotes);
    await user.type(veteranNotes, 'Ordered');
    await user.tab();

    const guardianRow = screen.getByRole('link', { name: 'Gina Guardian' }).closest('tr');
    await user.click(within(guardianRow).getByRole('button', { name: 'Apparel notes for Gina Guardian: Exchange' }));
    const guardianNotes = within(guardianRow).getByRole('textbox', { name: 'Apparel notes' });
    await user.clear(guardianNotes);
    await user.type(guardianNotes, 'Shipped');
    await user.tab();

    expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { apparel_notes: 'Ordered' });
    expect(onUpdate).toHaveBeenCalledWith('guard-1', 'Guardian', { apparel_notes: 'Shipped' });
  });

  test('shows apparel shirt size from apparel_shirt_size only, not application shirt', () => {
    render(
      <FlightDetailsGrid
        pairs={[buildApparelPair()]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...apparelProps}
      />
    );

    const veteranRow = screen.getByRole('link', { name: 'Vic Veteran' }).closest('tr');
    expect(within(veteranRow).getByRole('button', { name: 'Shirt size for Vic Veteran: L' })).toBeInTheDocument();
  });

  test('disables apparel size selects and notes when readOnly', () => {
    render(
      <FlightDetailsGrid
        pairs={[buildApparelPair()]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        readOnly
        {...apparelProps}
      />
    );

    expect(screen.getByText('Tall sizes')).toBeInTheDocument();
    expect(screen.getByText('Exchange')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Apparel notes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Shirt size' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Jacket size' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Shirt size for/ })).not.toBeInTheDocument();
  });
});

function rosterColumnCell(row, label) {
  const table = row.closest('table');
  const headers = within(table).getAllByRole('columnheader');
  const columnIndex = headers.findIndex((header) => header.textContent.trim() === label);
  if (columnIndex < 0) {
    throw new Error(`Roster column "${label}" was not found`);
  }
  return within(row).getAllByRole('cell')[columnIndex];
}

describe('FlightDetailsGrid - mail call preset (issue #284)', () => {
  const mailCallProps = { activityPreset: ACTIVITY_PRESETS.MAIL_CALL };

  function buildMailPair() {
    return {
      pairId: 'mail-pair',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        {
          type: 'Veteran',
          id: 'vet-1',
          name_first: 'Zoe',
          name_last: 'Zeta',
          mail_call_received: false,
          mail_call_adopt: true,
          mail_call_notes: 'Call Tuesday',
          bus: 'Alpha1',
          confirmed: true,
          medical_form: true,
          medical_level: 'Level 1',
          nofly: false,
        },
        {
          type: 'Guardian',
          id: 'grd-1',
          name_first: 'Gary',
          name_last: 'Zeta',
          training: 'Main',
          training_complete: true,
          bus: 'Alpha1',
          confirmed: true,
          medical_form: true,
          nofly: false,
        },
      ],
    };
  }

  function renderMailGrid(pairs, extra = {}) {
    const onUpdate = extra.onUpdate || jest.fn().mockResolvedValue(undefined);
    render(
      <FlightDetailsGrid
        pairs={pairs}
        onUpdate={onUpdate}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        {...mailCallProps}
        {...extra}
      />
    );
    return { onUpdate };
  }

  beforeEach(() => {
    toast.success.mockClear();
    toast.error.mockClear();
  });

  test('hides guardian rows when veterans focus is on (default mail call behavior)', () => {
    renderMailGrid([buildMailPair()], { veteransFocus: true });

    expect(screen.getByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gary Zeta' })).not.toBeInTheDocument();
  });

  test('shows guardian rows when veterans focus is off', () => {
    renderMailGrid([buildMailPair()], { veteransFocus: false });

    expect(screen.getByRole('link', { name: 'Zoe Zeta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Gary Zeta' })).toBeInTheDocument();
  });

  test('shows mail call columns, editable veteran cells, and an em dash for guardians', () => {
    renderMailGrid([buildMailPair()], { veteransFocus: false });

    expect(screen.getByRole('columnheader', { name: /^Mail Rcvd$/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /^Mail Adopt$/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /^Mail Call Notes$/ })).toBeInTheDocument();

    const veteranRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    const received = within(veteranRow).getByRole('button', { name: 'Mail call received' });
    const adopt = within(veteranRow).getByRole('button', { name: 'Mail call adopt' });
    const notes = within(veteranRow).getByRole('button', { name: 'Mail call notes for Zoe Zeta: Call Tuesday' });
    expect(received).toBeEnabled();
    expect(received).toHaveAttribute('aria-pressed', 'false');
    expect(adopt).toBeEnabled();
    expect(adopt).toHaveAttribute('aria-pressed', 'true');
    expect(notes).toHaveTextContent('Call Tuesday');
    expect(within(veteranRow).queryByText('—')).not.toBeInTheDocument();

    const guardianRow = screen.getByRole('link', { name: 'Gary Zeta' }).closest('tr');
    expect(within(guardianRow).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(guardianRow).queryByRole('textbox')).not.toBeInTheDocument();
    for (const label of ['Mail Rcvd', 'Mail Adopt', 'Mail Call Notes']) {
      const cell = rosterColumnCell(guardianRow, label);
      expect(cell).toHaveTextContent('—');
      expect(within(cell).queryByRole('checkbox')).not.toBeInTheDocument();
      expect(within(cell).queryByRole('textbox')).not.toBeInTheDocument();
    }
  });

  test('saves received and adopt through onUpdate and shows one toast each', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderMailGrid([buildMailPair()]);

    const veteranRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    await user.click(within(veteranRow).getByRole('button', { name: 'Mail call received' }));
    await user.click(within(veteranRow).getByRole('button', { name: 'Mail call adopt' }));

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { mail_call_received: true });
    });
    expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { mail_call_adopt: false });
    expect(toast.success).toHaveBeenCalledTimes(2);
    expect(toast.success).toHaveBeenNthCalledWith(1, 'Mail call received updated');
    expect(toast.success).toHaveBeenNthCalledWith(2, 'Mail call adoption updated');
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('saves mail call notes through onUpdate and shows one toast', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderMailGrid([buildMailPair()]);

    const veteranRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    await user.click(within(veteranRow).getByRole('button', { name: 'Mail call notes for Zoe Zeta: Call Tuesday' }));
    const notes = within(veteranRow).getByRole('textbox', { name: 'Mail call notes' });
    await user.clear(notes);
    await user.type(notes, 'Left at desk');
    await user.tab();

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('vet-1', 'Veteran', { mail_call_notes: 'Left at desk' });
    });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('Mail call notes updated');
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('disables mail call controls when readOnly', () => {
    renderMailGrid([buildMailPair()], { readOnly: true });

    expect(screen.getByRole('button', { name: 'Mail call received' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mail call adopt' })).toBeDisabled();
    expect(screen.getByText('Call Tuesday')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Mail call notes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mail call notes for/ })).not.toBeInTheDocument();
  });

  test('keeps mail call controls mounted when a read-only row re-renders', () => {
    const props = {
      pairs: [buildMailPair()],
      onUpdate: jest.fn(),
      nameFilter: '',
      statusFilter: 'all',
      busFilter: 'all',
      flightId: 'flight-1',
      flightName: 'Test Flight',
      readOnly: true,
      ...mailCallProps,
    };

    const { rerender } = render(<FlightDetailsGrid {...props} />);

    const received = screen.getByRole('button', { name: 'Mail call received' });
    const adopt = screen.getByRole('button', { name: 'Mail call adopt' });
    expect(received).toBeDisabled();
    expect(adopt).toBeDisabled();
    expect(screen.getByText('Call Tuesday')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Mail call notes' })).not.toBeInTheDocument();

    rerender(<FlightDetailsGrid {...props} nameFilter="zoe" />);

    expect(screen.getByRole('button', { name: 'Mail call received' })).toBe(received);
    expect(screen.getByRole('button', { name: 'Mail call adopt' })).toBe(adopt);
    expect(screen.getByText('Call Tuesday')).toBeInTheDocument();
  });

  test('shows a Vet Missing Mail chip once the guardian is trained', () => {
    const ready = buildMailPair();
    ready.pairId = 'ready';
    ready.people[0] = {
      ...ready.people[0],
      id: 'vet-ready',
      name_first: 'Ann',
      name_last: 'Apple',
      mail_call_received: true,
    };
    ready.people[1] = {
      ...ready.people[1],
      id: 'grd-ready',
      name_first: 'Gail',
      name_last: 'Apple',
    };
    const solo = {
      pairId: 'solo',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        {
          type: 'Veteran',
          id: 'vet-solo',
          name_first: 'Uma',
          name_last: 'Solo',
          mail_call_received: false,
          bus: 'Alpha1',
          confirmed: true,
          medical_form: true,
          medical_level: 'Level 1',
          nofly: false,
        },
      ],
    };

    render(
      <FlightDetailsGrid
        pairs={[buildMailPair(), ready, solo]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
      />
    );

    const zoeRow = screen.getByRole('link', { name: 'Zoe Zeta' }).closest('tr');
    const annRow = screen.getByRole('link', { name: 'Ann Apple' }).closest('tr');
    const umaRow = screen.getByRole('link', { name: 'Uma Solo' }).closest('tr');
    expect(within(zoeRow).getByText('Vet Missing Mail')).toBeInTheDocument();
    expect(within(annRow).getByText('Ready')).toBeInTheDocument();
    expect(within(annRow).queryByText('Vet Missing Mail')).not.toBeInTheDocument();
    expect(within(umaRow).queryByText('Vet Missing Mail')).not.toBeInTheDocument();
    expect(within(umaRow).getByText('Needs guardian')).toBeInTheDocument();
  });
});

const HEADSET_WEIGHTS = ['thin', 'light', 'regular', 'bold', 'fill', 'duotone'];

function svgPathSignature(svg) {
  return [...svg.querySelectorAll('path')].map((path) => path.getAttribute('d')).join('\n');
}

function rosterPerson(type, first, last, position) {
  return {
    type,
    id: `${type}-${first}`,
    name_first: first,
    name_last: last,
    bus: 'Alpha1',
    seat: '1A',
    confirmed: true,
    nofly: false,
    medical_form: true,
    ...(type === 'Guardian' ? { training_complete: true, training: 'Complete' } : { medical_level: 'Level 1' }),
    ...(position ? { crew: { crew_position: position, comms_username: 'radio1' } } : {}),
  };
}

describe('FlightDetailsGrid - crew marker (issue #240)', () => {
  let headsetSignatures;

  /* eslint-disable testing-library/no-render-in-lifecycle -- isolated Headset SVG fingerprints, not a page render */
  beforeAll(() => {
    headsetSignatures = new Set(
      HEADSET_WEIGHTS.map((weight) => {
        const view = render(<Headset weight={weight} />);
        const signature = svgPathSignature(view.container.querySelector('svg'));
        view.unmount();
        return signature;
      })
    );
    expect([...headsetSignatures].every((signature) => signature.length > 20)).toBe(true);
  });
  /* eslint-enable testing-library/no-render-in-lifecycle */

  function nameCell(personName) {
    return screen.getByRole('link', { name: personName }).closest('td');
  }

  function headsetMarks(cell) {
    return [...cell.querySelectorAll('svg')].filter((svg) => headsetSignatures.has(svgPathSignature(svg)));
  }

  function renderCrewRoster() {
    render(
      <FlightDetailsGrid
        pairs={[
          {
            pairId: 'paired',
            busMismatch: false,
            missingPairedPerson: false,
            people: [
              rosterPerson('Veteran', 'Daniel', 'Schneider'),
              rosterPerson('Guardian', 'Tracy', 'Stouffer', 'Bus Captain'),
            ],
          },
          {
            pairId: 'non-crew',
            busMismatch: false,
            missingPairedPerson: false,
            people: [rosterPerson('Veteran', 'Vic', 'Veteran'), rosterPerson('Guardian', 'Nina', 'Neighbor')],
          },
          {
            pairId: 'solo-crew',
            busMismatch: false,
            missingPairedPerson: false,
            people: [rosterPerson('Guardian', 'Casey', 'Crew', 'Tour Lead')],
          },
        ]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Test Flight"
        activityPreset={ACTIVITY_PRESETS.OPS}
      />
    );
  }

  function crewCell(personName) {
    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent.trim());
    const crewIndex = headers.indexOf('Crew');
    expect(crewIndex).toBeGreaterThan(-1);
    return within(screen.getByRole('link', { name: personName }).closest('tr')).getAllByRole('cell')[crewIndex];
  }

  test('shows a Headset icon with the position tooltip next to a paired crew guardian', () => {
    renderCrewRoster();

    const guardianCell = nameCell('Tracy Stouffer');
    const mark = within(guardianCell).getByLabelText('Bus Captain');
    const svg = mark.matches('svg') ? mark : mark.querySelector('svg');
    expect(headsetSignatures.has(svgPathSignature(svg))).toBe(true);
    expect(headsetMarks(guardianCell)).toHaveLength(1);

    const veteranCell = nameCell('Daniel Schneider');
    expect(within(veteranCell).queryByLabelText('Bus Captain')).not.toBeInTheDocument();
    expect(headsetMarks(veteranCell)).toHaveLength(0);
  });

  test('shows a Headset icon next to an unpaired crew guardian', () => {
    renderCrewRoster();

    const cell = nameCell('Casey Crew');
    const mark = within(cell).getByLabelText('Tour Lead');
    const svg = mark.matches('svg') ? mark : mark.querySelector('svg');
    expect(headsetSignatures.has(svgPathSignature(svg))).toBe(true);
    expect(headsetMarks(cell)).toHaveLength(1);
  });

  test('does not show a Headset icon for a guardian who is not crew', () => {
    renderCrewRoster();

    const cell = nameCell('Nina Neighbor');
    expect(headsetMarks(cell)).toHaveLength(0);
    expect(within(cell).queryByLabelText('Bus Captain')).not.toBeInTheDocument();
    expect(within(cell).queryByLabelText('Tour Lead')).not.toBeInTheDocument();
  });

  test('shows the crew position or an em dash in the Crew column', () => {
    renderCrewRoster();

    expect(crewCell('Tracy Stouffer')).toHaveTextContent('Bus Captain');
    expect(crewCell('Tracy Stouffer')).not.toHaveTextContent('radio1');
    expect(crewCell('Casey Crew')).toHaveTextContent('Tour Lead');
    expect(crewCell('Daniel Schneider')).toHaveTextContent('—');
    expect(crewCell('Nina Neighbor')).toHaveTextContent('—');
    expect(crewCell('Vic Veteran')).toHaveTextContent('—');
  });
});

describe('FlightDetailsGrid missing paired guardian (#376)', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  function mockViewport(width) {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: width,
    });
    window.matchMedia = jest.fn().mockImplementation((query) => {
      const max = /max-width:\s*(\d+(?:\.\d+)?)px/.exec(query);
      const min = /min-width:\s*(\d+(?:\.\d+)?)px/.exec(query);
      let matches = false;
      if (max) {
        matches = width <= Number(max[1]);
      } else if (min) {
        matches = width >= Number(min[1]);
      }
      return {
        matches,
        media: query,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      };
    });
  }

  function missingGuardianPair() {
    return {
      pairId: 'pair-missing',
      busMismatch: false,
      missingPairedPerson: true,
      people: [
        {
          type: 'Veteran',
          id: 'vet-sage',
          name_first: 'Sage',
          name_last: 'Testerly',
          bus: 'Alpha4',
          seat: '05C',
          confirmed: true,
          medical_form: true,
          medical_level: 'Level 1',
          nofly: false,
          mail_call_received: true,
        },
      ],
    };
  }

  function unpairedVeteranPair() {
    return {
      pairId: 'pair-unpaired',
      busMismatch: false,
      missingPairedPerson: false,
      people: [
        {
          type: 'Veteran',
          id: 'vet-rowan',
          name_first: 'Rowan',
          name_last: 'Mockridge',
          bus: 'Alpha1',
          seat: '06A',
          confirmed: true,
          medical_form: true,
          medical_level: 'Level 1',
          nofly: false,
          mail_call_received: true,
        },
      ],
    };
  }

  function busMismatchPair() {
    return {
      pairId: 'pair-mismatch',
      busMismatch: true,
      missingPairedPerson: false,
      people: [
        {
          type: 'Veteran',
          id: 'vet-harper',
          name_first: 'Harper',
          name_last: 'Testwell',
          bus: 'Alpha1',
          seat: '06B',
          confirmed: true,
          medical_form: true,
          medical_level: 'Level 1',
          nofly: false,
          mail_call_received: true,
        },
        {
          type: 'Guardian',
          id: 'grd-reese',
          name_first: 'Reese',
          name_last: 'Samplefield',
          bus: 'Alpha2',
          seat: '06B',
          confirmed: true,
          medical_form: true,
          training_complete: true,
          training: 'Complete',
          nofly: false,
        },
      ],
    };
  }

  function renderRoster(pairs, extraProps = {}) {
    return render(
      <FlightDetailsGrid
        pairs={pairs}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-1"
        flightName="Spring 2027 Sample Flight"
        {...extraProps}
      />
    );
  }

  test('desktop: missing paired guardian shows Missing Person and hides Add Guardian', () => {
    mockViewport(1280);
    renderRoster([missingGuardianPair()]);

    expect(screen.getByRole('link', { name: 'Sage Testerly' })).toBeInTheDocument();
    expect(screen.getByText('Paired guardian')).toBeInTheDocument();
    expect(screen.getAllByText('Missing Person').length).toBeGreaterThan(0);
    expect(screen.getByText('Paired guardian is not on this flight')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Move guardian/i })).not.toBeInTheDocument();
    expect(screen.queryByText('No guardian assigned')).not.toBeInTheDocument();
    expect(screen.queryByText('Needs guardian')).not.toBeInTheDocument();
  });

  test('desktop: veteran with no guardian still shows No guardian assigned and Add Guardian', () => {
    mockViewport(1280);
    renderRoster([unpairedVeteranPair()]);

    expect(screen.getByRole('link', { name: 'Rowan Mockridge' })).toBeInTheDocument();
    expect(screen.getByText('No guardian assigned')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Guardian' })).toBeInTheDocument();
    expect(screen.getByText('Needs guardian')).toBeInTheDocument();
    expect(screen.queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
  });

  test('desktop: guardian on another bus of this flight stays a Bus Mismatch', () => {
    mockViewport(1280);
    renderRoster([busMismatchPair()]);

    expect(screen.getByRole('link', { name: 'Harper Testwell' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Reese Samplefield' })).toBeInTheDocument();
    expect(screen.getByText('Bus mismatch')).toBeInTheDocument();
    expect(screen.queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('desktop: read-only roster hides Add Guardian for an unpaired veteran', () => {
    mockViewport(1280);
    renderRoster([unpairedVeteranPair()], { readOnly: true });

    expect(screen.getByText('No guardian assigned')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('mobile: missing paired guardian shows Missing Person and hides Add Guardian', () => {
    mockViewport(390);
    renderRoster([missingGuardianPair()]);

    const card = screen.getByRole('article', { name: 'Sage Testerly' });
    expect(within(card).getByText('Paired guardian')).toBeInTheDocument();
    expect(within(card).getAllByText('Missing Person').length).toBeGreaterThan(0);
    expect(within(card).getByText('Paired guardian is not on this flight')).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: /Move guardian/i })).not.toBeInTheDocument();
    expect(within(card).queryByText('No guardian assigned')).not.toBeInTheDocument();
    expect(within(card).queryByText('Needs guardian')).not.toBeInTheDocument();
  });

  test('mobile: veteran with no guardian still shows No guardian assigned and Add Guardian', () => {
    mockViewport(390);
    renderRoster([unpairedVeteranPair()]);

    const card = screen.getByRole('article', { name: 'Rowan Mockridge' });
    expect(within(card).getByText('No guardian assigned')).toBeInTheDocument();
    const addGuardian = within(card).getByRole('button', { name: 'Add Guardian' });
    expect(addGuardian).toBeInTheDocument();
    expect(within(card).getByText('Needs guardian')).toBeInTheDocument();
    expect(within(card).queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
  });

  test('mobile: read-only roster hides Add Guardian for an unpaired veteran', () => {
    mockViewport(390);
    renderRoster([unpairedVeteranPair()], { readOnly: true });

    const card = screen.getByRole('article', { name: 'Rowan Mockridge' });
    expect(within(card).getByText('No guardian assigned')).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('mobile: clicking Add Guardian opens the pairing dialog', async () => {
    const user = userEvent.setup();
    mockViewport(390);
    renderRoster([unpairedVeteranPair()]);

    const card = screen.getByRole('article', { name: 'Rowan Mockridge' });
    await user.click(within(card).getByRole('button', { name: 'Add Guardian' }));
    expect(await screen.findByRole('dialog', { name: 'Add Guardian for Rowan Mockridge' })).toBeInTheDocument();
  });

  test('does not offer Add Guardian when missingPairedPerson is set on an unpaired veteran', () => {
    mockViewport(1280);
    renderRoster([missingGuardianPair(), unpairedVeteranPair()]);

    expect(screen.getByText('Paired guardian is not on this flight')).toBeInTheDocument();
    expect(screen.getByText('No guardian assigned')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Add Guardian' })).toHaveLength(1);
  });
});
