import * as React from 'react';

import { config } from '@/config';
import { paths } from '@/paths';
import { ErrorFallback } from '@/components/core/error-fallback';

export const metadata = { title: `Internal server error | Errors | ${config.site.name}` };

export default function Page() {
  return (
    <ErrorFallback
      title="500: Something went wrong"
      message="We couldn't complete that request. Please try again or return to Search."
      illustration="/assets/error.svg"
      secondaryAction={{ label: 'Back to Search', href: paths.main.search.list }}
    />
  );
}
