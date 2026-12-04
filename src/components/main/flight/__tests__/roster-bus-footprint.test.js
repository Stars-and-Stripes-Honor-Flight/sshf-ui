import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { FlightDetailsGrid } from '../flight-details-grid';
import { guardian, mockViewport, readyPair, veteran } from '@/app/(main)/flights/details/test-fixtures/roster-screen-fixture';
import { styleDeclarations } from '@/app/(main)/flights/details/test-fixtures/style-contract';

const GUARDIAN_BUS_TITLE = "Guardian bus follows the veteran's bus";

function renderRoster(pairs) {
  mockViewport(1280);
  render(
    <FlightDetailsGrid
      pairs={pairs}
      onUpdate={jest.fn()}
      nameFilter=""
      statusFilter="all"
      busFilter="all"
      flightId="flight-340"
      flightName="Fall 2026 Flight"
    />
  );
}

function boxSize(element) {
  return {
    width: styleDeclarations(element, 'min-width').map((entry) => entry.value),
    height: styleDeclarations(element, 'min-height').map((entry) => entry.value),
  };
}

function guardianBusBox(row) {
  const titled = row.querySelector(`[title="${GUARDIAN_BUS_TITLE}"]`);
  if (titled) {
    return titled;
  }
  return [...row.querySelectorAll('*')].find((element) =>
    styleDeclarations(element, 'border-radius').some((entry) => entry.value === '16px')
  );
}

describe('guardian and veteran bus cells', () => {
  test('shows the raw guardian bus and explains that it follows the veteran', () => {
    renderRoster([readyPair]);

    const guardianRow = screen.getByRole('link', { name: 'Gus Example' }).closest('tr');
    expect(guardianRow).toHaveTextContent('Alpha4');
    expect(guardianRow).not.toHaveTextContent('Alpha Green');

    const note = guardianRow.querySelector(`[title="${GUARDIAN_BUS_TITLE}"]`);
    expect(note).not.toBeNull();
    expect(note).toHaveAttribute('title', GUARDIAN_BUS_TITLE);
  });

  test('gives the guardian bus cell and the veteran bus select the same 120 by 32 footprint', () => {
    renderRoster([readyPair]);

    const veteranRow = screen.getByRole('link', { name: 'Ada Example' }).closest('tr');
    const guardianRow = screen.getByRole('link', { name: 'Gus Example' }).closest('tr');
    const veteranBus = veteranRow.querySelector('[role="combobox"]');
    const guardianBus = guardianBusBox(guardianRow);

    expect(veteranBus).not.toBeNull();
    expect(guardianBus).not.toBeNull();

    const veteranSize = boxSize(veteranBus);
    const guardianSize = boxSize(guardianBus);
    expect(veteranSize.width).toContain('120px');
    expect(guardianSize.width).toContain('120px');
    expect(veteranSize.height).toContain('32px');
    expect(guardianSize.height).toContain('32px');
  });

  test('keeps an unassigned guardian bus neutral instead of an alarm color', () => {
    renderRoster([
      {
        pairId: 'none-bus',
        busMismatch: false,
        missingPairedPerson: false,
        people: [
          veteran({ id: 'vet-ada', name_first: 'Ada', name_last: 'Example', bus: 'None' }),
          guardian({ id: 'grd-gus', name_first: 'Gus', name_last: 'Example', bus: 'None' }),
        ],
      },
    ]);

    const guardianRow = screen.getByRole('link', { name: 'Gus Example' }).closest('tr');
    expect(guardianRow).toHaveTextContent('None');
    const note = guardianBusBox(guardianRow);
    expect(note).not.toBeNull();
    const background = styleDeclarations(note, 'background-color').map((entry) => entry.value.toLowerCase());
    expect(background.join(' ')).not.toMatch(/#fce4ec|rgb\(252,\s*228,\s*236\)/);
    expect(background).toContain('transparent');
  });
});
