import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FormSectionNavigation } from '../form-section-navigation';
import { emotionCss } from '@/test/theme-render';

describe('FormSectionNavigation', () => {
  test('pins section tabs at the measured app header height', async () => {
    const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
    document.documentElement.style.setProperty('--MainNav-height', '61px');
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
          <FormSectionNavigation sections={[{ id: 'details', label: 'Details' }]} />
        </>
      );

      const nav = screen.getByRole('navigation', { name: 'Form sections' });
      await waitFor(() => {
        expect(emotionCss(nav).map(({ text }) => text).join(' ')).toMatch(/top:\s*61px/);
      });
      expect(emotionCss(nav).map(({ text }) => text).join(' ')).not.toContain(
        '--StickyHeaderBar-height'
      );
    } finally {
      HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
      document.documentElement.style.removeProperty('--MainNav-height');
    }
  });
});
