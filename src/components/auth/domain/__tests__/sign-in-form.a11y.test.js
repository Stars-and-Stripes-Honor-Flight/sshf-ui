import * as React from 'react';
import { render } from '@testing-library/react';
import { axe } from 'jest-axe';
import '@testing-library/jest-dom';

import { SignInForm } from '../sign-in-form';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/hooks/use-user', () => ({
  useUser: () => ({ checkSession: jest.fn() }),
}));

jest.mock('@/lib/auth/domain/client', () => ({
  authClient: { signInWithOAuth: jest.fn() },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/components/core/logo', () => ({
  DynamicLogo: () => <div aria-hidden="true" data-testid="logo" />,
}));

describe('SignInForm accessibility', () => {
  test('has no detectable accessibility violations', async () => {
    const { container } = render(<SignInForm />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});