import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { renderSeatCell } from '../roster-cell-renderers';
import { getColumnConfig, ACTIVITY_PRESETS } from '../column-configs';
import { FlightDetailsGrid } from '../flight-details-grid';
import { mockViewport, readyPair } from '@/app/(main)/flights/details/test-fixtures/roster-screen-fixture';

function CapturingEditableField(props) {
  return (
    <div
      data-testid="seat-field-props"
      data-max-width={props.maxWidth}
      data-min-width={props.minWidth}
      data-input-min-width={props.inputProps?.style?.minWidth}
    >
      <input aria-label="seat" defaultValue={props.value} readOnly />
    </div>
  );
}

describe('seat column layout (issue #158)', () => {
  test('ops seat column has enough width for typical seat codes', () => {
    const seatColumn = getColumnConfig(ACTIVITY_PRESETS.OPS).find((col) => col.id === 'seat');
    expect(seatColumn.width).toBeGreaterThanOrEqual(112);
  });

  test('seat cell passes min width so short codes like 21F are not clipped', () => {
    render(
      renderSeatCell(
        { id: 'vet-1', seat: '21F' },
        'Veteran',
        {
          EditableField: CapturingEditableField,
          handleSeatChange: jest.fn(),
        }
      )
    );

    const propsNode = screen.getByTestId('seat-field-props');
    expect(Number(propsNode.getAttribute('data-min-width'))).toBeGreaterThanOrEqual(72);
    expect(propsNode.getAttribute('data-input-min-width')).toMatch(/ch/);
  });

  test('does not repeat the e.g., 04A placeholder in every seat cell', () => {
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
      />
    );

    const seatInputs = screen.getAllByRole('textbox', { name: /seat assignment/i });
    expect(seatInputs.length).toBeGreaterThan(1);
    for (const input of seatInputs) {
      expect(input).not.toHaveAttribute('placeholder', 'e.g., 04A');
      expect(input.getAttribute('placeholder') || '').toBe('');
    }
  });
});
