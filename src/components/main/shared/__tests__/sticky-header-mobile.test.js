import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';

import { StickyHeader } from '../sticky-header';
import { responsiveToken } from '@/test/theme-render';

function showStickyHeader() {
  Object.defineProperty(window, 'scrollY', { value: 200, writable: true, configurable: true });
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
}

describe('Sticky veteran header at 390px (#344)', () => {
  afterEach(() => {
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
  });

  test('uses 8px vertical padding on a phone and 16px from sm up', async () => {
    render(<StickyHeader name="Riley Quinn" status="Active" statusColor="success" type="veteran" />);
    showStickyHeader();

    const bar = await screen.findByTestId('sticky-header-bar');
    expect(responsiveToken(bar, 'padding-top')).toMatchObject({ xs: '8px', sm: '16px' });
    expect(responsiveToken(bar, 'padding-bottom')).toMatchObject({ xs: '8px', sm: '16px' });
  });
});
