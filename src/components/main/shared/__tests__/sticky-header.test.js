import * as React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';

import { StickyHeader } from '../sticky-header';
import { emotionCss } from '@/test/theme-render';
import { createTheme } from '@/styles/theme/create-theme';

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

function showStickyHeader() {
  Object.defineProperty(window, 'scrollY', {
    value: 200,
    writable: true,
    configurable: true,
  });
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
}

describe('StickyHeader', () => {
  afterEach(() => {
    Object.defineProperty(window, 'scrollY', {
      value: 0,
      writable: true,
      configurable: true,
    });
  });

  test('shows the sticky header bar after the page scrolls', async () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'Development';

    render(<StickyHeader name="Jane Doe" type="veteran" />);
    showStickyHeader();

    const bar = await screen.findByTestId('sticky-header-bar');
    expect(bar).toBeVisible();
    expect(bar).toHaveTextContent('Jane Doe');
  });

  test('occupies the app header top slot with the theme z-index', async () => {
    render(
      <ThemeProvider theme={theme}>
        <StickyHeader name="Riley Quinn" type="veteran" />
      </ThemeProvider>
    );
    showStickyHeader();

    const bar = await screen.findByTestId('sticky-header-bar');
    const css = emotionCss(bar).map(({ text }) => text).join(' ');
    const zIndex = Number(css.match(/z-index:\s*(\d+)/)?.[1]);

    expect(css).toMatch(/top:\s*0(?:px)?/);
    expect(zIndex).toBe(theme.zIndex.appBar);
  });

  test('matches the measured app header height and centers its content', async () => {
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
        <ThemeProvider theme={theme}>
          <>
            <div data-testid="main-nav-header" />
            <StickyHeader name="Riley Quinn" type="veteran" />
          </>
        </ThemeProvider>
      );

      showStickyHeader();

      const bar = await screen.findByTestId('sticky-header-bar');
      const css = emotionCss(bar).map(({ text }) => text).join(' ');
      expect(css).toMatch(/height:\s*61px/);
      expect(css).toMatch(/align-items:\s*center/);
    } finally {
      HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    }
  });
});
