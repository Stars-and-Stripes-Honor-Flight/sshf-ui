'use client';

import * as React from 'react';
import Link from 'next/link';
import MuiLink from '@mui/material/Link';
import Tooltip from '@mui/material/Tooltip';

const TOOLTIP_SX = {
  bgcolor: 'rgba(33,38,54,.95)',
  color: '#fff',
  fontSize: 12,
  '& .MuiTooltip-arrow': {
    color: 'rgba(33,38,54,.95)',
  },
};

/**
 * Person name link with ellipsis and a tooltip only when truncated.
 */
export function RosterNameLink({ href, children, tapTarget44 = false, 'aria-label': ariaLabel }) {
  const textRef = React.useRef(null);
  const [truncated, setTruncated] = React.useState(false);
  const fullName = typeof children === 'string' ? children : '';

  const checkTruncation = React.useCallback(() => {
    const el = textRef.current;
    if (!el) {
      return;
    }
    setTruncated(el.scrollWidth > el.clientWidth);
  }, []);

  React.useLayoutEffect(() => {
    checkTruncation();
    const el = textRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(checkTruncation);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fullName, checkTruncation]);

  const link = (
    <MuiLink
      component={Link}
      href={href}
      title={fullName}
      aria-label={ariaLabel ?? fullName}
      {...(tapTarget44 ? { 'data-tap-target': '44' } : {})}
      ref={textRef}
      sx={{
        color: 'primary.main',
        textDecoration: 'none',
        cursor: 'pointer',
        fontSize: 'inherit',
        fontWeight: 'inherit',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        minWidth: 0,
        flex: '0 1 auto',
        ...(tapTarget44 && {
          minHeight: 44,
          minWidth: 44,
          display: 'inline-flex',
          alignItems: 'center',
        }),
        '&:hover': {
          textDecoration: 'underline',
        },
      }}
    >
      {children}
    </MuiLink>
  );

  if (!truncated) {
    return link;
  }

  return (
    <Tooltip title={fullName} placement="top-start" arrow slotProps={{ tooltip: { sx: TOOLTIP_SX } }}>
      {link}
    </Tooltip>
  );
}