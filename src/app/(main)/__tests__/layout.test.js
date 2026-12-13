import * as React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import Layout from '../layout';

jest.mock('@/components/auth/auth-guard', () => ({
  AuthGuard: ({ children }) => <div data-testid="auth-guard">{children}</div>,
}));

jest.mock('@/components/main/layout/dynamic-layout', () => ({
  DynamicLayout: ({ children }) => <div data-testid="dynamic-layout">{children}</div>,
}));

jest.mock('@/components/auth/full-access-guard', () => ({
  FullAccessGuard: ({ children }) => children,
}));

describe('(main) layout', () => {
  test('wraps page content in AuthGuard before rendering the shell', () => {
    render(
      <Layout>
        <p>Protected page</p>
      </Layout>
    );

    const guard = screen.getByTestId('auth-guard');
    expect(guard).toContainElement(screen.getByText('Protected page'));
    expect(screen.getByTestId('dynamic-layout')).toBeInTheDocument();
  });
});