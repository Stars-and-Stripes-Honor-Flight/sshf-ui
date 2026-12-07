'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

import { paths } from '@/paths';

export default function Page() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace(paths.main.search.flights);
  }, [router]);

  return null;
}