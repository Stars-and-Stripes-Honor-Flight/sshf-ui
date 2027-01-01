'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Slide from '@mui/material/Slide';

import { useMainNavHeightPx } from '@/hooks/use-main-nav-height';
import { useStickyHeaderVisibility } from '@/hooks/use-sticky-header-visibility';
import { stickyHeaderBarSurfaceSx } from '@/components/main/shared/sticky-header-surface';

export function StickyHeaderShell({ children, visible }) {
  const scrollVisible = useStickyHeaderVisibility();
  const isVisible = visible ?? scrollVisible;
  const appHeaderHeightPx = useMainNavHeightPx();

  return (
    <Slide direction="down" in={isVisible} mountOnEnter unmountOnExit>
      <Box
        data-testid="sticky-header-bar"
        sx={(theme) => ({
          position: 'fixed',
          top: 0,
          left: { xs: 0, lg: 'var(--SideNav-width)' },
          right: 0,
          zIndex: theme.zIndex.appBar,
          height: `${appHeaderHeightPx}px`,
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          borderBottom: 1,
          borderColor: 'divider',
          boxShadow: theme.shadows[4],
          px: 3,
          ...stickyHeaderBarSurfaceSx(),
        })}
      >
        {children}
      </Box>
    </Slide>
  );
}
