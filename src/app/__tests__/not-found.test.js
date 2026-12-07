import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import NotFound from '../not-found';

describe('not-found', () => {
  test('links back to search', () => {
    render(<NotFound />);

    expect(screen.getByRole('heading', { name: '404: Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
  });
});
