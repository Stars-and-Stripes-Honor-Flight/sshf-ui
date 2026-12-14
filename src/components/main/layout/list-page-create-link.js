'use client';

import RouterLink from 'next/link';
import Button from '@mui/material/Button';
import { Plus as PlusIcon } from '@phosphor-icons/react/dist/ssr/Plus';

/** Contained create action for `ListPageLayout` headers (search, flights, etc.). */
export function ListPageCreateLink({ href, label }) {
  return (
    <Button
      component={RouterLink}
      href={href}
      variant="contained"
      startIcon={<PlusIcon size={16} aria-hidden />}
    >
      {label}
    </Button>
  );
}