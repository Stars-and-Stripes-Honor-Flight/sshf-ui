'use client';

import * as React from 'react';
import { catchError } from 'next/error';

import { logger } from '@/lib/default-logger';
import { ErrorFallback } from '@/components/core/error-fallback';

function SectionErrorFallback(props, { error, retry }) {
  React.useEffect(() => {
    logger.error('Section render error', error);
  }, [error]);

  return (
    <ErrorFallback
      title={props.title}
      message={props.message}
      illustration={props.illustration ?? '/assets/error.svg'}
      primaryAction={{ label: 'Try again', onClick: () => retry() }}
      secondaryAction={props.secondaryAction}
      helper={props.helper ?? 'If it keeps happening, contact an SSHF administrator.'}
    />
  );
}

export const SectionErrorBoundary = catchError(SectionErrorFallback);
