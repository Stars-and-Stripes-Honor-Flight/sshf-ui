import { signOutAndRedirect } from '@/lib/auth/sign-out';
import { authClient } from '@/lib/auth/domain/client';
import { paths } from '@/paths';

jest.mock('@/lib/auth/domain/client', () => ({
  authClient: {
    signOut: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('signOutAndRedirect (#32)', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    authClient.signOut.mockClear();
    delete window.location;
    window.location = { href: 'http://localhost/search' };
  });

  afterEach(() => {
    window.location = originalLocation;
  });

  test('clears the session and sends the user to sign-in', async () => {
    await signOutAndRedirect();

    expect(authClient.signOut).toHaveBeenCalledTimes(1);
    expect(window.location.href).toBe(paths.auth.domain.signIn);
  });
});
