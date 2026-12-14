'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';

import { useGridCompact } from '@/components/core/grid/use-grid-compact';

const CHROME_SHADOW_LIGHT = '0 1px 2px rgba(16, 24, 40, 0.08), 0 8px 16px -12px rgba(16, 24, 40, 0.28)';
const CHROME_SHADOW_DARK = '0 1px 0 rgba(255, 255, 255, 0.08), 0 10px 18px -14px rgba(0, 0, 0, 0.72)';

function publishChromeHeight(node) {
  const shell = node.closest('[data-grid-shell]');
  const host = shell && shell !== node ? shell : node.parentElement;
  if (!host) {
    return;
  }

  const height = Math.ceil(node.getBoundingClientRect().height);
  const next = `${height}px`;
  if (host.style.getPropertyValue('--GridChrome-height') !== next) {
    host.style.setProperty('--GridChrome-height', next);
  }
}

/**
 * Sticky grid toolbar wrapper at md and up. Below 900px it stays in normal flow.
 * Publishes its height as `--GridChrome-height` on the grid shell (or its parent),
 * never on `documentElement`.
 */
export function GridChrome({ children, variant = 'default' }) {
  const ref = React.useRef(null);
  const isCompact = useGridCompact();
  const outlinedCard = variant === 'outlinedCard';

  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) {
      return undefined;
    }

    publishChromeHeight(node);

    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      publishChromeHeight(node);
    });
    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, []);

  const chromeBody = (
    <Box
      ref={ref}
      data-grid-chrome=""
      data-sticky={outlinedCard || isCompact ? 'false' : 'true'}
      sx={(theme) => ({
        position: outlinedCard || isCompact ? 'static' : 'sticky',
        top: outlinedCard || isCompact ? 'auto' : 'var(--AppHeader-height, 56px)',
        zIndex: outlinedCard || isCompact ? 'auto' : 20,
        bgcolor: 'background.paper',
        color: 'text.primary',
        ...(outlinedCard
          ? {}
          : {
              borderBottom: '1px solid',
              borderColor: 'divider',
              boxShadow: isCompact
                ? 'none'
                : theme.palette.mode === 'dark'
                  ? CHROME_SHADOW_DARK
                  : CHROME_SHADOW_LIGHT,
            }),
      })}
    >
      {outlinedCard ? (
        <Stack spacing={2} sx={{ p: 2 }}>
          {children}
        </Stack>
      ) : (
        children
      )}
    </Box>
  );

  if (outlinedCard) {
    return (
      <Card variant="outlined" sx={{ overflow: 'hidden' }}>
        {chromeBody}
      </Card>
    );
  }

  return chromeBody;
}
