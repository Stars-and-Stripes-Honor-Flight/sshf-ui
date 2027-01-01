import * as React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';

import { StickyHeader } from '../sticky-header';
import { StickyHeaderShell } from '../sticky-header-shell';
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
  const originalEnvironment = process.env.NEXT_PUBLIC_ENVIRONMENT;

  afterEach(() => {
    if (originalEnvironment === undefined) {
      delete process.env.NEXT_PUBLIC_ENVIRONMENT;
    } else {
      process.env.NEXT_PUBLIC_ENVIRONMENT = originalEnvironment;
    }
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

  test('is translucent when the environment banner is shown', async () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'Development';

    render(<StickyHeader name="Jane Doe" type="veteran" />);
    showStickyHeader();

    expect(await screen.findByTestId('sticky-header-bar')).toHaveAttribute(
      'data-translucent',
      'true'
    );
  });

  test('is not translucent in production', async () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = 'Production';

    render(<StickyHeader name="Jane Doe" type="veteran" />);
    showStickyHeader();

    expect(await screen.findByTestId('sticky-header-bar')).toHaveAttribute(
      'data-translucent',
      'false'
    );
  });

  test('stacks below the app header using the shared height and theme z-index', async () => {
    render(
      <ThemeProvider theme={theme}>
        <StickyHeader name="Riley Quinn" type="veteran" />
      </ThemeProvider>
    );
    showStickyHeader();

    const bar = await screen.findByTestId('sticky-header-bar');
    const css = emotionCss(bar).map(({ text }) => text).join(' ');
    const zIndex = Number(css.match(/z-index:\s*(\d+)/)?.[1]);

    expect(css).toMatch(/top:\s*var\(--AppHeader-height,\s*var\(--MainNav-height,\s*56px\)\)/);
    expect(zIndex).toBeLessThan(theme.zIndex.appBar);
    expect(zIndex).toBeGreaterThan(0);
  });

  test('publishes the measured bar height while it is visible', async () => {
    const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
      if (this.getAttribute('data-testid') === 'sticky-header-bar') {
        return {
          bottom: 48,
          height: 48,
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
          <StickyHeaderShell visible>Riley Quinn</StickyHeaderShell>
        </ThemeProvider>
      );

      await screen.findByTestId('sticky-header-bar');
      expect(document.documentElement.style.getPropertyValue('--StickyHeaderBar-height')).toBe(
        '48px'
      );
    } finally {
      HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    }
  });
});
