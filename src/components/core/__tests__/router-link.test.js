import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { RouterButton, RouterTextLink } from '@/components/core/router-link';

describe('RouterButton', () => {
  test('renders a link with the href instead of a nested button', () => {
    render(
      <RouterButton href="/search" variant="contained">
        Back to Search
      </RouterButton>
    );

    const link = screen.getByRole('link', { name: 'Back to Search' });
    expect(link).toHaveAttribute('href', '/search');
    expect(screen.queryByRole('button', { name: 'Back to Search' })).not.toBeInTheDocument();
  });
});

describe('RouterTextLink', () => {
  test('renders a link with the href and its children', () => {
    render(<RouterTextLink href="/veterans">Veterans</RouterTextLink>);

    expect(screen.getByRole('link', { name: 'Veterans' })).toHaveAttribute('href', '/veterans');
  });
});
