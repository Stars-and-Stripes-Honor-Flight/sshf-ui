import * as React from 'react';

import { config } from '@/config';
import { paths } from '@/paths';
import { ErrorFallback } from '@/components/core/error-fallback';

export const metadata = { title: `Not found | Errors | ${config.site.name}` };

export default function Page() {
  return (
    <ErrorFallback
      title="404: Page not found"
      message="This page could not be found. Check the address or return to Search."
      illustration="/assets/not-found.svg"
      secondaryAction={{ label: 'Back to Search', href: paths.main.search.list }}
    />
  );
}
