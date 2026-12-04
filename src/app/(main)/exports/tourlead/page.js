'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

export default function TourLeadExportPage() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace('/reports?report=tour-lead');
  }, [router]);

  return null;
}