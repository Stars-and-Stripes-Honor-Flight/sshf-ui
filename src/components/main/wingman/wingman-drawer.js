'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';

import { useGridCompact } from '@/components/core/grid/use-grid-compact';
import { WingmanPanel } from '@/components/main/wingman/wingman-panel';
import { useWingman } from '@/components/main/wingman/wingman-context';

const WINGMAN_WIDTH = 420;
const WINGMAN_Z_INDEX = 900;

function focusWingmanTrigger(buttonRef) {
  const trigger = buttonRef?.current;
  if (trigger instanceof HTMLElement) {
    trigger.focus();
  }
}

export function WingmanDrawer() {
  const isMobileSheet = useGridCompact();
  const { open, close, buttonRef, panelId, panelBusy } = useWingman();
  const inputRef = React.useRef(null);

  const handleClose = React.useCallback(() => {
    close();
    focusWingmanTrigger(buttonRef);
  }, [buttonRef, close]);

  React.useLayoutEffect(() => {
    if (!open) {
      return undefined;
    }
    inputRef.current?.focus();
    return undefined;
  }, [open]);

  React.useEffect(() => {
    if (!open) {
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
  }, [open, handleClose]);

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
          role: 'dialog',
          'aria-modal': true,
          'aria-label': 'Wingman assistant',
          sx: {
            maxHeight: '85vh',
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
          },
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, p: 2, outline: 'none', position: 'relative' }}>
          {open ? <WingmanPanel inputRef={inputRef} compact onResultNavigate={handleClose} /> : null}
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
        width: open ? WINGMAN_WIDTH : 0,
        flexShrink: 0,
        zIndex: WINGMAN_Z_INDEX,
        '& .MuiDrawer-paper': {
          width: WINGMAN_WIDTH,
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
          component="aside"
          id={panelId}
          aria-label="Wingman assistant"
          aria-busy={panelBusy || undefined}
          sx={{ display: 'flex', flexDirection: 'column', height: '100%', p: 2, minHeight: 0, position: 'relative' }}
        >
          <WingmanPanel inputRef={inputRef} />
        </Box>
      ) : null}
    </Drawer>
  );
}