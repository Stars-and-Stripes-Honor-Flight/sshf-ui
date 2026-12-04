'use client';

import * as React from 'react';
import RouterLink from 'next/link';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';

/**
 * @param {{ segments: { label: string, href?: string }[] }} props
 */
export function DetailBreadcrumb({ segments }) {
  return (
    <Breadcrumbs aria-label="Breadcrumb">
      {segments.map((segment, index) => {
        const isLast = index === segments.length - 1;

        if (!isLast && segment.href) {
          return (
            <Link
              component={RouterLink}
              href={segment.href}
              key={`${segment.label}-${index}`}
              underline="hover"
              color="inherit"
            >
              {segment.label}
            </Link>
          );
        }

        return (
          <Typography color="text.primary" key={`${segment.label}-${index}`} variant="body2">
            {segment.label}
          </Typography>
        );
      })}
    </Breadcrumbs>
  );
}