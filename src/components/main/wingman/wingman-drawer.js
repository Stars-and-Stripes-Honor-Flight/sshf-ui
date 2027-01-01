'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import { useTheme } from '@mui/material/styles';

import { useGridCompact } from '@/components/core/grid/use-grid-compact';
import { wingmanMobileSheetPaperSx } from '@/components/main/wingman/wingman-panel-styles';
import { WingmanAnnouncer } from '@/components/main/wingman/wingman-conversation';
import {
  WINGMAN_DRAWER_WIDTH_CSS_VAR,
  WINGMAN_DRAWER_WIDTH_PX,
} from '@/components/main/wingman/wingman-layout';
import { WingmanPanel } from '@/components/main/wingman/wingman-panel';
import { useWingman } from '@/components/main/wingman/wingman-context';
const WINGMAN_Z_INDEX = 900;

function focusWingmanTrigger(buttonRef) {
  const trigger = buttonRef?.current;
  if (trigger instanceof HTMLElement) {
    trigger.focus();
  }
}

export function WingmanDrawer() {
  const theme = useTheme();
  const isMobileSheet = useGridCompact();
  const { open, close, buttonRef, panelId, panelBusy } = useWingman();
  const inputRef = React.useRef(null);
  const panelRef = React.useRef(null);

  const handleClose = React.useCallback(() => {
    close();
    focusWingmanTrigger(buttonRef);
  }, [buttonRef, close]);

  const handleDesktopKeyDown = React.useCallback(
    (event) => {
      if (event.key !== 'Escape') {
        return;
      }
      const root = panelRef.current;
      const active = typeof document !== 'undefined' ? document.activeElement : null;
      if (!root || !(active instanceof Node) || !root.contains(active)) {
        return;
      }
      event.preventDefault();
      handleClose();
    },
    [handleClose]
  );

  React.useLayoutEffect(() => {
    if (!open || isMobileSheet) {
      return undefined;
    }
    inputRef.current?.focus();
    return undefined;
  }, [open, isMobileSheet]);

  React.useEffect(() => {
    if (isMobileSheet || typeof document === 'undefined') {
      return undefined;
    }
    const root = document.documentElement;
    if (open) {
      root.style.setProperty(WINGMAN_DRAWER_WIDTH_CSS_VAR, `${WINGMAN_DRAWER_WIDTH_PX}px`);
    } else {
      root.style.removeProperty(WINGMAN_DRAWER_WIDTH_CSS_VAR);
    }
    return () => {
      root.style.removeProperty(WINGMAN_DRAWER_WIDTH_CSS_VAR);
    };
  }, [open, isMobileSheet]);

  React.useEffect(() => {
    if (!open || !isMobileSheet) {
      return undefined;
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isMobileSheet, handleClose]);

  if (isMobileSheet) {
    return (
      <SwipeableDrawer
        anchor="bottom"
        open={open}
        onClose={handleClose}
        onOpen={() => {}}
        disableSwipeToOpen
        ModalProps={{ keepMounted: true }}
        PaperProps={{
          id: panelId,
          role: 'dialog',
          'aria-modal': true,
          'aria-label': 'Wingman assistant',
          'aria-busy': panelBusy || undefined,
          sx: wingmanMobileSheetPaperSx(theme),
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            px: 2,
            pt: 1,
            pb: 0,
            outline: 'none',
            position: 'relative',
          }}
        >
          <Box
            aria-hidden
            sx={{
              alignSelf: 'center',
              width: 40,
              height: 4,
              mb: 1,
              borderRadius: 999,
              bgcolor: 'action.disabled',
              flexShrink: 0,
            }}
          />
          {open ? (
            <>
              <WingmanAnnouncer />
              <WingmanPanel inputRef={inputRef} compact onResultNavigate={handleClose} />
            </>
          ) : null}
        </Box>
      </SwipeableDrawer>
    );
  }

  return (
    <Drawer
      variant="persistent"
      anchor="right"
      open={open}
      ModalProps={{ hideBackdrop: true, disableScrollLock: true }}
      sx={{
        width: open ? WINGMAN_DRAWER_WIDTH_PX : 0,
        flexShrink: 0,
        zIndex: WINGMAN_Z_INDEX,
        '& .MuiDrawer-paper': {
          width: WINGMAN_DRAWER_WIDTH_PX,
          top: 'var(--AppHeader-height, 56px)',
          height: 'calc(100% - var(--AppHeader-height, 56px))',
          borderLeft: 1,
          borderColor: 'divider',
          boxSizing: 'border-box',
          zIndex: WINGMAN_Z_INDEX,
        },
      }}
    >
      {open ? (
        <Box
          ref={panelRef}
          component="aside"
          id={panelId}
          aria-label="Wingman assistant"
          aria-busy={panelBusy || undefined}
          onKeyDown={handleDesktopKeyDown}
          sx={{ display: 'flex', flexDirection: 'column', height: '100%', p: 2, minHeight: 0, position: 'relative' }}
        >
          <WingmanAnnouncer />
          <WingmanPanel inputRef={inputRef} />
        </Box>
      ) : null}
    </Drawer>
  );
}