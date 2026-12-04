'use client';

import * as React from 'react';

import { UserContext } from '@/contexts/auth/domain/user-context';
import { UserProvider } from '@/contexts/auth/user-context';

/**
 * App routes are wrapped by UserProvider in client-providers. Isolated page tests
 * render a single page without that shell; this avoids useUser() throwing while
 * not nesting a second provider in the real app.
 */
export function ListPageUserShell({ children }) {
  const existing = React.useContext(UserContext);

  if (existing) {
    return children;
  }

  return <UserProvider>{children}</UserProvider>;
}