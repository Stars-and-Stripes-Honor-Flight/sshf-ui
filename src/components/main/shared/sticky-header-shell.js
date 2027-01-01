'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Slide from '@mui/material/Slide';

import { getEnvironmentBanner } from '@/lib/environment';
import { useStickyHeaderVisibility } from '@/hooks/use-sticky-header-visibility';
import { stickyHeaderBarSurfaceSx } from '@/components/main/shared/sticky-header-surface';

export function StickyHeaderShell({ children, visible }) {
  const [environmentBanner, setEnvironmentBanner] = React.useState(null);
  const scrollVisible = useStickyHeaderVisibility();
  const isVisible = visible ?? scrollVisible;

  React.useEffect(() => {
    setEnvironmentBanner(getEnvironmentBanner());
  }, []);

  const showEnvironmentBanner = Boolean(environmentBanner?.show);

  return (
    <Slide direction="down" in={isVisible} mountOnEnter unmountOnExit>
      <Box
        data-testid="sticky-header-bar"
        data-translucent={showEnvironmentBanner ? 'true' : 'false'}
        sx={(theme) => ({
          position: 'fixed',
          top: 0,
          left: { xs: 0, lg: 'var(--SideNav-width)' },
          right: 0,
          zIndex: 1300,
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