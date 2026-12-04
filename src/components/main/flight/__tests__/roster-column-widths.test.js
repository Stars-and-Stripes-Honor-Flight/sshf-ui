import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { FlightDetailsGrid } from '../flight-details-grid';
import { mockViewport, readyPair } from '@/app/(main)/flights/details/test-fixtures/roster-screen-fixture';
import { styleDeclarations } from '@/app/(main)/flights/details/test-fixtures/style-contract';

describe('roster grid column widths', () => {
  test('pins the name column at 216px without wrapping, and uses 48px expand and 40px index columns', () => {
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

    const nameHeader = screen.getByRole('columnheader', { name: 'Veteran/Guardian' });
    expect(styleDeclarations(nameHeader, 'min-width').map((entry) => entry.value)).toContain('216px');

    const nameLink = screen.getByRole('link', { name: 'Ada Example' });
    expect(styleDeclarations(nameLink, 'white-space').map((entry) => entry.value)).toContain('nowrap');

    const headers = screen.getAllByRole('columnheader');
    expect(styleDeclarations(headers[0], 'width').map((entry) => entry.value)).toContain('48px');
    expect(styleDeclarations(headers[1], 'width').map((entry) => entry.value)).toContain('40px');
  });
});
