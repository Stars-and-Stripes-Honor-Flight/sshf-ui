import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import {
  RosterClickToEditCell,
  RosterClickToEditProvider,
  rosterCellAriaLabel,
  rosterCellKey,
  useRosterClickToEdit,
} from '../roster-click-to-edit-cell';

function Harness({ children, readOnly = false }) {
  return <RosterClickToEditProvider readOnly={readOnly}>{children}</RosterClickToEditProvider>;
}

describe('rosterCellAriaLabel', () => {
  test('includes field, person, and current value', () => {
    expect(rosterCellAriaLabel('Shirt size', 'Ada Example', 'Large')).toBe('Shirt size for Ada Example: Large');
  });

  test('uses the empty placeholder when the value is blank', () => {
    expect(rosterCellAriaLabel('Seat', 'Ada Example', '')).toBe('Seat for Ada Example: —');
  });
});

describe('RosterClickToEditCell', () => {
  test('renders a read-mode button and mounts the editor only after activation', async () => {
    const user = userEvent.setup();
    render(
      <Harness>
        <RosterClickToEditCell
          cellKey={rosterCellKey('vet-1', 'Veteran', 'seat')}
          kind="text"
          fieldLabel="Seat"
          personName="Ada Example"
          displayValue="09E"
        >
          <input aria-label="Veteran seat assignment" defaultValue="09E" />
        </RosterClickToEditCell>
      </Harness>
    );

    const button = screen.getByRole('button', { name: 'Seat for Ada Example: 09E' });
    expect(button).toHaveAttribute('type', 'button');
    expect(screen.queryByRole('textbox', { name: 'Veteran seat assignment' })).not.toBeInTheDocument();

    await user.click(button);

    expect(screen.getByRole('textbox', { name: 'Veteran seat assignment' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Seat for Ada Example: 09E' })).not.toBeInTheDocument();
  });

  test('shows a muted placeholder on an empty editable cell', () => {
    render(
      <Harness>
        <RosterClickToEditCell
          cellKey={rosterCellKey('vet-1', 'Veteran', 'notes')}
          kind="multiline"
          fieldLabel="Apparel notes"
          personName="Ada Example"
          displayValue=""
          placeholder="Add…"
        >
          <textarea aria-label="Apparel notes" />
        </RosterClickToEditCell>
      </Harness>
    );

    expect(screen.getByRole('button', { name: 'Apparel notes for Ada Example: Add…' })).toHaveTextContent('Add…');
  });

  test('keeps non-editable cells as plain text', () => {
    render(
      <Harness readOnly>
        <RosterClickToEditCell
          cellKey={rosterCellKey('vet-1', 'Veteran', 'seat')}
          kind="text"
          fieldLabel="Seat"
          personName="Ada Example"
          displayValue="09E"
        >
          <input aria-label="Veteran seat assignment" defaultValue="09E" />
        </RosterClickToEditCell>
      </Harness>
    );

    expect(screen.getByText('09E')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Seat for Ada Example/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  test('keeps a cell key with quotes or backslashes on the read-mode button', () => {
    const cellKey = 'Veteran:vet"1\\x:seat';
    render(
      <Harness>
        <RosterClickToEditCell
          cellKey={cellKey}
          kind="text"
          fieldLabel="Seat"
          personName="Ada Example"
          displayValue="09E"
        >
          <input aria-label="Veteran seat assignment" defaultValue="09E" />
        </RosterClickToEditCell>
      </Harness>
    );

    expect(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' })).toHaveAttribute(
      'data-roster-cell',
      cellKey
    );
  });

  test('activates with Space without requiring a click', async () => {
    const user = userEvent.setup();
    render(
      <Harness>
        <RosterClickToEditCell
          cellKey={rosterCellKey('vet-1', 'Veteran', 'seat')}
          kind="text"
          fieldLabel="Seat"
          personName="Ada Example"
          displayValue="09E"
        >
          <input aria-label="Veteran seat assignment" defaultValue="09E" />
        </RosterClickToEditCell>
      </Harness>
    );

    screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }).focus();
    await user.keyboard(' ');
    expect(screen.getByRole('textbox', { name: 'Veteran seat assignment' })).toBeInTheDocument();
  });

  test('activates with Enter and Space without requiring a click', async () => {
    const user = userEvent.setup();
    render(
      <Harness>
        <RosterClickToEditCell
          cellKey={rosterCellKey('vet-1', 'Veteran', 'seat')}
          kind="text"
          fieldLabel="Seat"
          personName="Ada Example"
          displayValue="09E"
        >
          <input aria-label="Veteran seat assignment" defaultValue="09E" />
        </RosterClickToEditCell>
      </Harness>
    );

    screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'Veteran seat assignment' })).toBeInTheDocument();
  });

  test('activating one cell does not re-render a sibling cell', async () => {
    const user = userEvent.setup();
    const siblingRenders = { count: 0 };

    function SiblingCell() {
      useRosterClickToEdit();
      siblingRenders.count += 1;
      return (
        <RosterClickToEditCell
          cellKey={rosterCellKey('vet-1', 'Veteran', 'bus')}
          kind="select"
          fieldLabel="Bus"
          personName="Ada Example"
          displayValue="Alpha Green"
        >
          <select aria-label="Bus for Ada Example" defaultValue="Alpha4" />
        </RosterClickToEditCell>
      );
    }

    render(
      <Harness>
        <RosterClickToEditCell
          cellKey={rosterCellKey('vet-1', 'Veteran', 'seat')}
          kind="text"
          fieldLabel="Seat"
          personName="Ada Example"
          displayValue="09E"
        >
          <input aria-label="Veteran seat assignment" defaultValue="09E" />
        </RosterClickToEditCell>
        <SiblingCell />
      </Harness>
    );

    const rendersAfterMount = siblingRenders.count;
    await user.click(screen.getByRole('button', { name: 'Seat for Ada Example: 09E' }));

    expect(screen.getByRole('textbox', { name: 'Veteran seat assignment' })).toBeInTheDocument();
    expect(siblingRenders.count).toBe(rendersAfterMount);
  });
});
