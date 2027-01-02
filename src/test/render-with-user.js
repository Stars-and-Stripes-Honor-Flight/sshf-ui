import React from 'react';
import { render } from '@testing-library/react';

import { UserContext } from '@/contexts/auth/user-context';

/**
 * Isolated page tests have no app shell. Provide the same context UserProvider
 * does, with a fictional user, so useUser() does not throw.
 */
const fictionalUser = {
  id: 'user-casey-quinn',
  email: 'casey.quinn@example.com',
  firstName: 'Casey',
  lastName: 'Quinn',
  name: 'Casey Quinn',
  hasAccess: true,
  permissions: [],
};

export function renderWithUser(
  ui,
  { permissions = fictionalUser.permissions, hasAccess = fictionalUser.hasAccess, flights = [] } = {}
) {
  const value = {
    user: { ...fictionalUser, permissions, hasAccess },
    error: null,
    isLoading: false,
    flightsLoading: false,
    flights,
    checkSession: async () => {},
  };

  return render(<UserContext.Provider value={value}>{ui}</UserContext.Provider>);
}
