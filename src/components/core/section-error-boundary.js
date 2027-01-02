'use client';

import * as React from 'react';
import { catchError } from 'next/error';

import { logRedactedError } from '@/lib/log-redaction';
import { ErrorFallback } from '@/components/core/error-fallback';

function SectionErrorFallback(props, { error, retry }) {
  React.useEffect(() => {
    logRedactedError('Section render error', error);
  }, [error]);

  return (
    <ErrorFallback
      announce
      component={props.component ?? 'section'}
      title={props.title}
      message={props.message}
      illustration={props.illustration ?? '/assets/error.svg'}
      primaryAction={{
        label: 'Try again',
        icon: 'retry',
        onClick: () => {
          props.onRetry?.();
          retry();
        },
      }}
      secondaryAction={props.secondaryAction}
      helper={props.helper ?? 'If it keeps happening, contact an SSHF administrator.'}
    />
  );
}

export const SectionErrorBoundary = catchError(SectionErrorFallback);
