'use client';

import * as React from 'react';

import { paths } from '@/paths';
import { logger } from '@/lib/default-logger';
import { ErrorFallback } from '@/components/core/error-fallback';

export const ROUTE_ERROR_TITLE = 'Something went wrong';
export const ROUTE_ERROR_MESSAGE = 'This page couldn’t be displayed. Try again, or go back to Search.';
export const ROUTE_ERROR_HELPER = 'If it keeps happening, contact an SSHF administrator.';

export function RouteErrorFallback({ error, retry }) {
  React.useEffect(() => {
    logger.error('Route render error', error);
  }, [error]);

  return (
    <ErrorFallback
      title={ROUTE_ERROR_TITLE}
      message={ROUTE_ERROR_MESSAGE}
      illustration="/assets/error.svg"
      primaryAction={{ label: 'Try again', onClick: () => retry() }}
      secondaryAction={{ label: 'Back to Search', href: paths.main.search.list }}
      helper={ROUTE_ERROR_HELPER}
    />
  );
}
