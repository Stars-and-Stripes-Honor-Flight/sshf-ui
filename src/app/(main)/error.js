'use client';

import { RouteErrorFallback } from '@/components/core/route-error-fallback';

export default function Error({ error, retry }) {
  return <RouteErrorFallback error={error} retry={retry} component="div" />;
}
