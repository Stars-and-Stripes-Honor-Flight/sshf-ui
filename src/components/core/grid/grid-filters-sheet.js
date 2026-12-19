'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { X as XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { GRID_TOUCH_TARGET_SX } from '@/components/core/grid/grid-touch-targets';
import { useGridCompact } from '@/components/core/grid/use-grid-compact';

const sheetPaperSx = {
  m: 0,
  width: '100%',
  maxWidth: '100%',
  maxHeight: '85vh',
  borderTopLeftRadius: 16,
  borderTopRightRadius: 16,
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
};

const defaultPopoverAnchor = { vertical: 'bottom', horizontal: 'right' };
const defaultPopoverTransform = { vertical: 'top', horizontal: 'right' };

/**
 * Extra filters. Below md: bottom sheet (drawer) or dialog. At md+ with `anchorEl`: anchored popover.
 * Without `anchorEl` at md+: centered dialog (search mobile filters).
 * Simple picks inside should apply immediately; primary action usually closes the surface.
 */
export function GridFiltersSheet({
  open,
  onClose,
  title = 'Filters',
  subtitle,
  children,
  onApply,
  anchorEl = null,
  surfaceId = 'grid-filters-surface',
  popoverWidth = 392,
  anchorOrigin = defaultPopoverAnchor,
  transformOrigin = defaultPopoverTransform,
  compactPresentation = 'dialog',
  showGrabHandle = false,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  returnFocusRef,
  titleId: titleIdProp,
}) {
  const isCompact = useGridCompact();
  const generatedTitleId = React.useId();
  const titleId = titleIdProp ?? generatedTitleId;

  const handleClose = React.useCallback(() => {
    onClose();
    const focusTarget = returnFocusRef?.current;
    if (focusTarget instanceof HTMLElement) {
      focusTarget.focus();
    }
  }, [onClose, returnFocusRef]);

  const resolvedPrimaryLabel =
    primaryActionLabel ??
    (onApply ? 'Apply' : isCompact && compactPresentation === 'sheet' ? 'Done' : 'Done');
  const handlePrimary = () => {
    if (onPrimaryAction) {
      onPrimaryAction();
    } else if (onApply) {
      onApply();
    } else {
      handleClose();
    }
  };

  if (!isCompact && anchorEl) {
    return (
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={anchorOrigin}
        transformOrigin={transformOrigin}
        slotProps={{
          paper: {
            id: surfaceId,
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': titleId,
            sx: { width: popoverWidth, maxWidth: 'calc(100vw - 16px)', p: 0 },
          },
        }}
      >
        <Stack spacing={0}>
          <Box sx={{ px: 2, pt: 2, pb: 1 }}>
            <Typography id={titleId} variant="h6">
              {title}
            </Typography>
            {subtitle ? (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            ) : null}
          </Box>
          <Box sx={{ px: 2, pb: 1 }}>{children}</Box>
          <Divider />
          <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ p: 2 }}>
            {secondaryActionLabel && onSecondaryAction ? (
              <Button variant="outlined" onClick={onSecondaryAction} sx={GRID_TOUCH_TARGET_SX}>
                {secondaryActionLabel}
              </Button>
            ) : null}
            <Button variant="contained" onClick={handlePrimary} sx={GRID_TOUCH_TARGET_SX}>
              {resolvedPrimaryLabel}
            </Button>
          </Stack>
        </Stack>
      </Popover>
    );
  }

  if (isCompact && compactPresentation === 'sheet') {
    const showHandle = showGrabHandle !== false;
    return (
      <Drawer
        anchor="bottom"
        open={open}
        onClose={handleClose}
        ModalProps={{ keepMounted: true }}
        slotProps={{
          paper: {
            sx: {
              maxHeight: '85vh',
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
            },
          },
        }}
      >
        <Box
          id={surfaceId}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-presentation="bottom-sheet"
          sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, outline: 'none' }}
        >
          {showHandle ? (
            <Box sx={{ pt: 1, pb: 0.5, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
              <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: 'divider' }} />
            </Box>
          ) : null}
          <Box
            sx={{
              px: 2,
              py: 1.5,
              borderBottom: 1,
              borderColor: 'divider',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <Stack spacing={0.25}>
              <Typography id={titleId} variant="h6">
                {title}
              </Typography>
              {subtitle ? (
                <Typography variant="body2" color="text.secondary">
                  {subtitle}
                </Typography>
              ) : null}
            </Stack>
            <IconButton aria-label="Close filters" onClick={handleClose} sx={GRID_TOUCH_TARGET_SX}>
              <XIcon size={20} />
            </IconButton>
          </Box>
          <Box sx={{ flex: 1, overflow: 'auto', px: 2, py: 2 }}>{children}</Box>
          <Stack
            direction="row"
            spacing={1}
            sx={{ px: 2, py: 2, borderTop: 1, borderColor: 'divider', flexShrink: 0 }}
          >
            {secondaryActionLabel && onSecondaryAction ? (
              <Button variant="outlined" fullWidth onClick={onSecondaryAction} sx={GRID_TOUCH_TARGET_SX}>
                {secondaryActionLabel}
              </Button>
            ) : null}
            <Button variant="contained" fullWidth onClick={handlePrimary} sx={GRID_TOUCH_TARGET_SX}>
              {resolvedPrimaryLabel}
            </Button>
          </Stack>
        </Box>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby={titleId}
      slotProps={{
        paper: {
          id: surfaceId,
          'data-filters-presentation': isCompact ? 'sheet' : 'dialog',
          sx: isCompact ? sheetPaperSx : undefined,
        },
      }}
      sx={
        isCompact
          ? {
              '& .MuiDialog-container': { alignItems: 'flex-end' },
            }
          : undefined
      }
    >
      <DialogTitle id={titleId}>{title}</DialogTitle>
      {subtitle ? (
        <Typography variant="body2" color="text.secondary" sx={{ px: 3, mt: -1, mb: 1 }}>
          {subtitle}
        </Typography>
      ) : null}
      <DialogContent>{children}</DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Button type="button" onClick={handleClose} sx={GRID_TOUCH_TARGET_SX}>
          Close
        </Button>
        {onApply ? (
          <Button type="button" variant="contained" onClick={onApply} sx={GRID_TOUCH_TARGET_SX}>
            Apply
          </Button>
        ) : null}
      </DialogActions>
    </Dialog>
  );
}