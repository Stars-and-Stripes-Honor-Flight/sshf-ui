'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { paths } from '@/paths';

import { PageTitle } from './page-title';
import { VerticalLayout } from './vertical/vertical-layout';

export function DynamicLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const navigateToHome = React.useCallback(() => {
    router.push(paths.main.overview);
  }, [router]);

  return (
    <>
      <PageTitle pathname={pathname} />
      <VerticalLayout navigateToHome={navigateToHome}>{children}</VerticalLayout>
    </>
  );
}
