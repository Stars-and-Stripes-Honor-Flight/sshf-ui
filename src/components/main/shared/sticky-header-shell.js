'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Slide from '@mui/material/Slide';

import { getEnvironmentBanner } from '@/lib/environment';
import { useStickyHeaderVisibility } from '@/hooks/use-sticky-header-visibility';
import { stickyHeaderBarSurfaceSx } from '@/components/main/shared/sticky-header-surface';

const STICKY_HEADER_BAR_HEIGHT_VAR = '--StickyHeaderBar-height';

export function StickyHeaderShell({ children, visible }) {
  const [environmentBanner, setEnvironmentBanner] = React.useState(null);
  const scrollVisible = useStickyHeaderVisibility();
  const isVisible = visible ?? scrollVisible;
  const barRef = React.useRef(null);

  const setBarRef = React.useCallback((node) => {
    const root = document.documentElement;
    const current = barRef.current;

    if (current?.observer) {
      current.observer.disconnect();
    }
    if (current?.updateHeight) {
      window.removeEventListener('resize', current.updateHeight);
    }

    barRef.current = null;
    if (!node) {
      root.style.removeProperty(STICKY_HEADER_BAR_HEIGHT_VAR);
      return;
    }

    const updateHeight = () => {
      const height = Math.ceil(node.getBoundingClientRect().height);
      if (height > 0) {
        root.style.setProperty(STICKY_HEADER_BAR_HEIGHT_VAR, `${height}px`);
      }
    };

    updateHeight();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHeight) : null;
    observer?.observe(node);
    window.addEventListener('resize', updateHeight);
    barRef.current = { observer, updateHeight };
  }, []);

  React.useEffect(() => {
    setEnvironmentBanner(getEnvironmentBanner());
  }, []);

  const showEnvironmentBanner = Boolean(environmentBanner?.show);

  return (
    <Slide direction="down" in={isVisible} mountOnEnter unmountOnExit>
      <Box
        ref={setBarRef}
        data-testid="sticky-header-bar"
        data-translucent={showEnvironmentBanner ? 'true' : 'false'}
        sx={(theme) => ({
          position: 'fixed',
          top: 'var(--AppHeader-height, var(--MainNav-height, 56px))',
          left: { xs: 0, lg: 'var(--SideNav-width)' },
          right: 0,
          zIndex: (theme) => theme.zIndex.appBar - 50,
          borderBottom: 1,
          borderColor: 'divider',
          boxShadow: theme.shadows[4],
          px: 3,
          py: { xs: 1, sm: 2 },
          ...stickyHeaderBarSurfaceSx(showEnvironmentBanner, theme),
        })}
      >
        {children}
      </Box>
    </Slide>
  );
}