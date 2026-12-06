'use client';

import RouterLink from 'next/link';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';

/**
 * MUI controls that navigate with next/link.
 * Server Components cannot pass RouterLink themselves: Next.js refuses to
 * serialize that function into a Client Component during prerender.
 */
export function RouterButton(props) {
  return <Button component={RouterLink} {...props} />;
}

export function RouterTextLink(props) {
  return <Link component={RouterLink} {...props} />;
}
