'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

export default function CallCenterFollowupExportPage() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace('/reports?report=call-center-follow-up');
  }, [router]);

  return null;
}