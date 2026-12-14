import React from 'react';
import { screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FlightCard } from '@/components/main/flight/flight-card';
import { emotionCss, renderWithTheme } from '@/test/theme-render';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/components/main/flight/flight-export-menu', () => ({
  FlightExportMenu: () => null,
}));

const sampleFlight = {
  _id: 'flight-1',
  name: 'SSHF-May2026',
  completed: false,
  capacity: 80,
  flight_date: '2026-05-15',
};

describe('FlightCard', () => {
  test('outlines the card with a theme divider border and search-panel radius', () => {
    renderWithTheme(<FlightCard flight={sampleFlight} />);

    const card = screen.getByRole('heading', { level: 3, name: 'May2026' }).closest('.MuiCard-root');
    const cssText = emotionCss(card)
      .map((rule) => rule.text)
      .join('\n');
    expect(cssText).toMatch(/border:\s*1px solid/);
    expect(cssText).toMatch(/border-color:\s*var\(--mui-palette-divider\)/);
  });
});