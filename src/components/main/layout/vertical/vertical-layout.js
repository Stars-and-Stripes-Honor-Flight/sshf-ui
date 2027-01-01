'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import GlobalStyles from '@mui/material/GlobalStyles';

import { usePermissions } from '@/hooks/use-permissions';
import { useSettings } from '@/hooks/use-settings';

import { WingmanDrawer } from '@/components/main/wingman/wingman-drawer';
import { WingmanProvider, useWingman } from '@/components/main/wingman/wingman-context';

import { layoutConfig } from '../config';
import { getVisibleNavItems } from '../nav-access';
import { MainNav } from './main-nav';
import { SideNav } from './side-nav';

const WINGMAN_PANEL_WIDTH = '420px';

function VerticalLayoutChrome({ children, navItems, animateSideNavWidth }) {
  const { open: wingmanOpen } = useWingman();

  return (
    <Box
      sx={{
        display: 'flex',
        flex: '1 1 auto',
        flexDirection: 'column',
        pl: { lg: 'var(--SideNav-width)' },
        pr: { md: wingmanOpen ? WINGMAN_PANEL_WIDTH : 0 },
        ...(animateSideNavWidth
          ? {
              '@media (min-width: 1200px) and (prefers-reduced-motion: no-preference)': {
                transition: 'padding-left 200ms ease, padding-right 200ms ease',
              },
            }
          : {}),
      }}
    >
      <MainNav items={navItems} />
      <Box sx={{ display: 'flex', flex: '1 1 auto', minWidth: 0, minHeight: 0 }}>
        <Box
          component="main"
          sx={{
            '--Content-margin': '0 auto',
            '--Content-maxWidth': 'var(--maxWidth-xl)',
            '--Content-paddingX': '24px',
            '--Content-paddingY': { xs: '24px', lg: '64px' },
            '--Content-padding': 'var(--Content-paddingY) var(--Content-paddingX)',
            '--Content-width': '100%',
            display: 'flex',
            flex: '1 1 auto',
            flexDirection: 'column',
            minWidth: 0,
          }}
        >
          {children}
        </Box>
        <WingmanDrawer />
      </Box>
    </Box>
  );
}

export const SIDE_NAV_COLLAPSED_STORAGE_KEY = 'sshf.sideNavCollapsed';
export const SIDE_NAV_WIDTH_EXPANDED = '280px';
export const SIDE_NAV_WIDTH_COLLAPSED = '68px';

export function VerticalLayout({ children, navigateToHome }) {
  const { settings } = useSettings();
  const { can } = usePermissions();
  const navItems = getVisibleNavItems(layoutConfig.navItems, can);
  const [collapsed, setCollapsed] = React.useState(false);
  const [animateSideNavWidth, setAnimateSideNavWidth] = React.useState(false);

  React.useEffect(() => {
    try {
      const stored = localStorage.getItem(SIDE_NAV_COLLAPSED_STORAGE_KEY);
      if (stored === 'true') {
        setCollapsed(true);
      }
    } catch {
      // ignore storage errors
    }

    const frame = requestAnimationFrame(() => {
      setAnimateSideNavWidth(true);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  const handleCollapsedChange = React.useCallback((nextCollapsed) => {
    setAnimateSideNavWidth(true);
    setCollapsed(nextCollapsed);
    try {
      localStorage.setItem(SIDE_NAV_COLLAPSED_STORAGE_KEY, String(nextCollapsed));
    } catch {
      // ignore storage errors
    }
  }, []);

  const sideNavWidth = collapsed ? SIDE_NAV_WIDTH_COLLAPSED : SIDE_NAV_WIDTH_EXPANDED;

  return (
    <React.Fragment>
      <GlobalStyles
        styles={{
          body: {
            '--MainNav-height': '56px',
            '--MainNav-zIndex': 1000,
            '--SideNav-zIndex': 1100,
            '--MobileNav-width': '320px',
            '--MobileNav-zIndex': 1100,
          },
        }}
      />
      <WingmanProvider navigateToHome={navigateToHome}>
        <Box
          sx={{
            '--SideNav-width': sideNavWidth,
            bgcolor: 'var(--mui-palette-background-default)',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            minHeight: '100%',
          }}
        >
          <SideNav
            animateWidth={animateSideNavWidth}
            collapsed={collapsed}
            color={settings.navColor}
            items={navItems}
            onCollapsedChange={handleCollapsedChange}
          />
          <VerticalLayoutChrome navItems={navItems} animateSideNavWidth={animateSideNavWidth}>
            {children}
          </VerticalLayoutChrome>
        </Box>
      </WingmanProvider>
    </React.Fragment>
  );
}