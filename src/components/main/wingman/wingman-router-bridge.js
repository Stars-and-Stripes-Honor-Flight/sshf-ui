'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

import { paths } from '@/paths';
import { WingmanProvider } from '@/components/main/wingman/wingman-context';

export function WingmanRouterBridge({ children }) {
  const router = useRouter();
  const navigateToHome = React.useCallback(() => {
    router.push(paths.main.overview);
  }, [router]);

  return <WingmanProvider navigateToHome={navigateToHome}>{children}</WingmanProvider>;
}