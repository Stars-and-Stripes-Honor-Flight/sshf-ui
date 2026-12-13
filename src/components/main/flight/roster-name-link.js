'use client';

import * as React from 'react';
import Link from 'next/link';
import Box from '@mui/material/Box';
import MuiLink from '@mui/material/Link';
import Tooltip from '@mui/material/Tooltip';
import { useTheme } from '@mui/material/styles';

import { rosterAccessiblePrimaryColor } from '@/components/main/flight/roster-accessible-primary';

const TOOLTIP_SX = {
  bgcolor: 'rgba(33,38,54,.95)',
  color: '#fff',
  fontSize: 12,
  '& .MuiTooltip-arrow': {
    color: 'rgba(33,38,54,.95)',
  },
};

const ELLIPSIS_TEXT_SX = {
  display: 'block',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  minWidth: 0,
};

/**
 * Person name link with ellipsis and a tooltip only when truncated.
 */
export function RosterNameLink({ href, children, tapTarget44 = false, 'aria-label': ariaLabel }) {
  const theme = useTheme();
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

  const nameContent =
    tapTarget44 && typeof children === 'string' ? (
      <Box component="span" ref={textRef} sx={{ ...ELLIPSIS_TEXT_SX, width: '100%' }}>
        {children}
      </Box>
    ) : (
      children
    );

  const link = (
    <MuiLink
      component={Link}
      href={href}
      aria-label={ariaLabel ?? fullName}
      {...(tapTarget44 ? { 'data-tap-target': '44' } : {})}
      {...(!tapTarget44 ? { ref: textRef } : {})}
      sx={{
        color: rosterAccessiblePrimaryColor(theme),
        textDecoration: 'none',
        cursor: 'pointer',
        fontSize: 'inherit',
        fontWeight: 'inherit',
        minWidth: 0,
        maxWidth: '100%',
        overflow: 'hidden',
        ...(!tapTarget44 && {
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
          flex: '0 1 auto',
        }),
        ...(tapTarget44 && {
          minHeight: 44,
          minWidth: 44,
          width: '100%',
          display: 'inline-flex',
          alignItems: 'center',
        }),
        '&:hover': {
          textDecoration: 'underline',
        },
      }}
    >
      {nameContent}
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