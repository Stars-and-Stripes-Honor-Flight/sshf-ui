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

  test('matches the app-header height and centers content without responsive vertical padding', async () => {
    const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
      if (this.getAttribute('data-testid') === 'main-nav-header') {
        return {
          bottom: 61,
          height: 61,
          left: 0,
          right: 390,
          top: 0,
          width: 390,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        };
      }
      return originalGetBoundingClientRect.call(this);
    };

    try {
      render(
        <>
          <div data-testid="main-nav-header" />
          <StickyHeader name="Riley Quinn" status="Active" statusColor="success" type="veteran" />
        </>
      );
      showStickyHeader();

      const bar = await screen.findByTestId('sticky-header-bar');
      expect(responsiveToken(bar, 'height')).toMatchObject({ xs: '61px' });
      expect(responsiveToken(bar, 'align-items')).toMatchObject({ xs: 'center' });
      expect(responsiveToken(bar, 'padding-top')).toMatchObject({ xs: undefined, sm: undefined });
      expect(responsiveToken(bar, 'padding-bottom')).toMatchObject({ xs: undefined, sm: undefined });
    } finally {
      HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    }
  });
});
