'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

export default function FlightRosterExportPage() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace('/reports?report=flight-roster');
  }, [router]);

  return null;
}