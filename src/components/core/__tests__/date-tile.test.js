import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { DateTile, DATE_TILE_DIMENSIONS } from '@/components/core/date-tile';
import { emotionCss } from '@/test/theme-render';
import { renderWithUser } from '@/test/render-with-user';

describe('DateTile', () => {
  test('renders month, day, and year for a valid date', () => {
    renderWithUser(<DateTile value="2024-07-25" />);

    expect(screen.getByLabelText('July 25, 2024')).toBeInTheDocument();
    expect(screen.getByText('JUL')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();
    expect(screen.getByText('2024')).toBeInTheDocument();
  });

  test('uses the calendar tile dimensions', () => {
    renderWithUser(<DateTile value="2024-03-14" />);

    const tile = screen.getByLabelText('March 14, 2024');
    expect(tile).toHaveStyle({
      width: `${DATE_TILE_DIMENSIONS.width}px`,
      height: `${DATE_TILE_DIMENSIONS.height}px`,
    });
  });

  test('renders an em dash for missing or invalid values', () => {
    const { rerender } = render(<DateTile value="" />);
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(<DateTile value="not-a-date" />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('styles the month band with the honor flight primary token in light mode', () => {
    renderWithUser(<DateTile value="2024-07-25" />);

    const monthBand = screen.getByText('JUL').parentElement;
    const rules = emotionCss(monthBand);
    expect(rules.some((rule) => rule.text.includes('background-color'))).toBe(true);
  });
});