import { signOutAndRedirect } from '@/lib/auth/sign-out';
import { authClient } from '@/lib/auth/domain/client';
import { paths } from '@/paths';

jest.mock('@/lib/auth/domain/client', () => ({
  authClient: {
    signOut: jest.fn().mockResolvedValue(undefined),
  },
}));

function trackLocationAssignments() {
  const implSymbol = Object.getOwnPropertySymbols(window.location).find((symbol) => symbol.description === 'impl');
  const impl = window.location[implSymbol];
  const proto = Object.getPrototypeOf(impl);
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'href');
  const assigned = [];
  Object.defineProperty(proto, 'href', {
    configurable: true,
    enumerable: descriptor.enumerable,
    get: descriptor.get,
    set(value) {
      assigned.push(String(value));
    },
  });
  return {
    assigned,
    restore() {
      Object.defineProperty(proto, 'href', descriptor);
    },
  };
}

describe('signOutAndRedirect (#32)', () => {
  beforeEach(() => {
    authClient.signOut.mockClear();
  });

  test('clears the session and sends the user to sign-in', async () => {
    const location = trackLocationAssignments();

    try {
      await signOutAndRedirect();

      expect(authClient.signOut).toHaveBeenCalledTimes(1);
      expect(location.assigned).toEqual([paths.auth.domain.signIn]);
    } finally {
      location.restore();
    }
  });
});
