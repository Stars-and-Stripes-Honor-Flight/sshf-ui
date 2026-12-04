import * as React from 'react';

import { UserContext } from '@/contexts/auth/user-context';

const emptyUserContext = {
  user: null,
  error: null,
  isLoading: false,
  checkSession: async () => {},
};

export function useUser() {
  const context = React.useContext(UserContext);

  return context ?? emptyUserContext;
}
