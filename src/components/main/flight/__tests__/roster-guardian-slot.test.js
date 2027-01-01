/**
 * Failing tests for #376 — shared roster guardian slot.
 *
 * A veteran whose paired guardian is not on this flight (`missingPairedPerson`)
 * shows the Missing Person state and does not offer Add Guardian. A veteran
 * with no guardian at all still shows "No guardian assigned" and Add Guardian.
 * People in these fixtures are fictional.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { RosterGuardianSlot } from '../roster-guardian-slot';

function veteran(overrides = {}) {
  return {
    type: 'Veteran',
    id: 'vet-sage',
    name_first: 'Sage',
    name_last: 'Testerly',
    bus: 'Alpha4',
    seat: '05C',
    confirmed: true,
    nofly: false,
    ...overrides,
  };
}

function guardian(overrides = {}) {
  return {
    type: 'Guardian',
    id: 'grd-jamie',
    name_first: 'Jamie',
    name_last: 'Testcase',
    bus: 'Alpha4',
    seat: '04B',
    confirmed: true,
    nofly: false,
    ...overrides,
  };
}

function missingGuardianPair(overrides = {}) {
  return {
    pairId: 'pair-missing',
    busMismatch: false,
    missingPairedPerson: true,
    people: [veteran()],
    ...overrides,
  };
}

function unpairedPair(overrides = {}) {
  return {
    pairId: 'pair-unpaired',
    busMismatch: false,
    missingPairedPerson: false,
    people: [veteran({ id: 'vet-rowan', name_first: 'Rowan', name_last: 'Mockridge' })],
    ...overrides,
  };
}

function pairedPair() {
  return {
    pairId: 'pair-ready',
    busMismatch: false,
    missingPairedPerson: false,
    people: [veteran({ id: 'vet-finley', name_first: 'Finley', name_last: 'Demoson' }), guardian()],
  };
}

describe('RosterGuardianSlot (#376)', () => {
  test('shows the Missing Person state when the paired guardian is not on this flight', () => {
    render(<RosterGuardianSlot pair={missingGuardianPair()} onAddGuardian={jest.fn()} />);

    expect(screen.getByText('Paired guardian')).toBeInTheDocument();
    expect(screen.getByText('Missing Person')).toBeInTheDocument();
    expect(screen.getByText('Paired guardian is not on this flight')).toBeInTheDocument();
    expect(screen.queryByText('No guardian assigned')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('does not offer Add Guardian or a move action for a missing paired guardian', () => {
    render(<RosterGuardianSlot pair={missingGuardianPair()} onAddGuardian={jest.fn()} />);

    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Move guardian/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /View veteran/i })).not.toBeInTheDocument();
  });

  test('treats missingPairedPerson as Missing Person even when the veteran has no guardian on the pair', () => {
    render(
      <RosterGuardianSlot
        pair={missingGuardianPair({ missingPairedPerson: true })}
        onAddGuardian={jest.fn()}
      />
    );

    expect(screen.getByText('Paired guardian is not on this flight')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('shows No guardian assigned and Add Guardian when the veteran has no guardian', async () => {
    const user = userEvent.setup();
    const onAddGuardian = jest.fn();
    const pair = unpairedPair();

    render(<RosterGuardianSlot pair={pair} onAddGuardian={onAddGuardian} />);

    expect(screen.getByText('No guardian assigned')).toBeInTheDocument();
    expect(screen.queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
    expect(screen.queryByText('Missing Person')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Guardian' }));
    expect(onAddGuardian).toHaveBeenCalledTimes(1);
    expect(onAddGuardian).toHaveBeenCalledWith(pair.people[0]);
  });

  test('hides Add Guardian in read-only mode but still shows No guardian assigned', () => {
    render(<RosterGuardianSlot pair={unpairedPair()} readOnly onAddGuardian={jest.fn()} />);

    expect(screen.getByText('No guardian assigned')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
  });

  test('renders nothing when the guardian is on this flight', () => {
    const { container } = render(<RosterGuardianSlot pair={pairedPair()} onAddGuardian={jest.fn()} />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText('No guardian assigned')).not.toBeInTheDocument();
    expect(screen.queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
  });

  test('renders nothing for a guardian-only crew row', () => {
    const { container } = render(
      <RosterGuardianSlot
        pair={{
          pairId: 'crew-1',
          busMismatch: false,
          missingPairedPerson: false,
          people: [guardian({ id: 'grd-crew', name_first: 'Casey', name_last: 'Crew' })],
        }}
        onAddGuardian={jest.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  test('does not invent a reverse missing-veteran slot when only the guardian is on the flight', () => {
    const { container } = render(
      <RosterGuardianSlot
        pair={{
          pairId: 'pair-missing-vet',
          busMismatch: false,
          missingPairedPerson: true,
          people: [guardian()],
        }}
        onAddGuardian={jest.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('button', { name: 'Add Guardian' })).not.toBeInTheDocument();
    expect(screen.queryByText('Paired guardian is not on this flight')).not.toBeInTheDocument();
  });
});
