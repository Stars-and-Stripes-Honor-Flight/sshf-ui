import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';

import { StickyHeader } from '../sticky-header';

function showStickyHeader() {
  Object.defineProperty(window, 'scrollY', { value: 200, writable: true, configurable: true });
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
}

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

describe('Sticky veteran header at 390px (#344)', () => {
  afterEach(() => {
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
  });

  test('uses a short header on a phone so it does not eat the form', async () => {
    installMatchMedia(true);
    render(<StickyHeader name="Riley Quinn" status="Active" statusColor="success" type="veteran" />);
    showStickyHeader();

    const bar = await screen.findByTestId('sticky-header-bar');
    expect(bar).toHaveStyle({ paddingTop: '8px', paddingBottom: '8px' });
  });
});
