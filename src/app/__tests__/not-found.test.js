import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import NotFound from '../not-found';

describe('not-found', () => {
  test('links back to search', () => {
    render(<NotFound />);

    expect(screen.getByRole('heading', { name: '404: Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
  });

  test('uses the shared fallback illustration and layout', () => {
    render(<NotFound />);

    expect(document.querySelector('img[src="/assets/not-found.svg"]')).toBeInTheDocument();
    expect(
      screen.getByText('This page could not be found. Check the address or return to Search.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
