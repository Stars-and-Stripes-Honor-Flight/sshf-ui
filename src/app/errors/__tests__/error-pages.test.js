import * as React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import NotFoundPage from '../not-found/page';
import NotAuthorizedPage from '../not-authorized/page';
import InternalServerErrorPage from '../internal-server-error/page';

describe('error pages', () => {
  test('404 page has calm copy and links to search', () => {
    render(<NotFoundPage />);

    expect(screen.getByRole('heading', { name: '404: Page not found' })).toBeInTheDocument();
    expect(screen.getByText(/could not be found/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
    expect(document.querySelector('img[src="/assets/not-found.svg"]')).toBeInTheDocument();
  });

  test('401 page has calm copy and links to search', () => {
    render(<NotAuthorizedPage />);

    expect(screen.getByRole('heading', { name: '401: Access required' })).toBeInTheDocument();
    expect(screen.getByText(/authorized sshf account/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
  });

  test('500 page has calm copy and links to search', () => {
    render(<InternalServerErrorPage />);

    expect(screen.getByRole('heading', { name: '500: Something went wrong' })).toBeInTheDocument();
    expect(screen.getByText(/couldn.*complete that request/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Search' })).toHaveAttribute('href', '/search');
    expect(document.querySelector('img[src="/assets/error.svg"]')).toBeInTheDocument();
  });
});
