import * as React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FlightStickyHeader } from '@/components/main/flight/flight-sticky-header';
import { STICKY_HEADER_SCROLL_THRESHOLD_PX } from '@/hooks/use-sticky-header-visibility';

function showStickyHeader() {
  Object.defineProperty(window, 'scrollY', {
    value: STICKY_HEADER_SCROLL_THRESHOLD_PX + 1,
    writable: true,
    configurable: true,
  });
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
}

describe('FlightStickyHeader', () => {
  afterEach(() => {
    Object.defineProperty(window, 'scrollY', {
      value: 0,
      writable: true,
      configurable: true,
    });
  });

  test('reveals flight name and Active chip after the shared scroll threshold', async () => {
    render(
      <FlightStickyHeader
        flightName="SSHF-May2026"
        flightDate="2026-05-15"
        isCompleted={false}
        filled={42}
        capacity={80}
      />
    );

    expect(screen.queryByTestId('sticky-header-bar')).not.toBeInTheDocument();

    showStickyHeader();

    expect(await screen.findByTestId('sticky-header-bar')).toBeInTheDocument();
    expect(screen.getByText('May2026')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText(/42 \/ 80 filled/i)).toBeInTheDocument();
    expect(screen.getByText(/Viewing Flight/i)).toBeInTheDocument();
  });
});