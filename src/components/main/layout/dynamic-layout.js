'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

import { PageTitle } from './page-title';
import { VerticalLayout } from './vertical/vertical-layout';

export function DynamicLayout({ children }) {
  const pathname = usePathname();

  return (
    <>
      <PageTitle pathname={pathname} />
      <VerticalLayout>{children}</VerticalLayout>
    </>
  );
}
