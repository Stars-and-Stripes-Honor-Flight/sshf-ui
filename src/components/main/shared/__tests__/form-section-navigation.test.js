import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FormSectionNavigation } from '../form-section-navigation';
import { emotionCss } from '@/test/theme-render';

describe('FormSectionNavigation', () => {
  test('keeps section tabs below the single occupied header slot', () => {
    document.documentElement.style.setProperty('--StickyHeaderBar-height', '48px');

    render(<FormSectionNavigation sections={[{ id: 'details', label: 'Details' }]} />);

    const nav = screen.getByRole('navigation', { name: 'Form sections' });
    const css = emotionCss(nav).map(({ text }) => text).join(' ');

    expect(css).toMatch(
      /top:\s*max\(var\(--AppHeader-height,\s*var\(--MainNav-height,\s*56px\)\),\s*var\(--StickyHeaderBar-height,\s*0px\)\)/
    );
  });
});
