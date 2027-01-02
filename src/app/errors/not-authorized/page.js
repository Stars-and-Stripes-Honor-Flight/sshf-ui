import * as React from 'react';

import { config } from '@/config';
import { AccessDenied } from '@/components/core/access-denied';

export const metadata = { title: `Not authorized | Errors | ${config.site.name}` };

export default function Page() {
  return <AccessDenied />;
}
