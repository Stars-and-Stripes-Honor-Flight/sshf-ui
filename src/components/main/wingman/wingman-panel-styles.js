export function wingmanAssistantCardSx(theme) {
  return {
    flex: 1,
    minWidth: 0,
    borderColor: 'divider',
    ...theme.applyStyles('dark', {
      borderColor: 'rgba(255, 255, 255, 0.12)',
      bgcolor: 'rgba(255, 255, 255, 0.04)',
    }),
  };
}

export function wingmanOutlinedChipSx(theme) {
  return {
    height: 'auto',
    width: 'fit-content',
    maxWidth: '100%',
    py: 0.75,
    borderColor: 'text.secondary',
    '& .MuiChip-label': { whiteSpace: 'normal', textAlign: 'left' },
    ...theme.applyStyles('dark', {
      color: 'rgba(255, 255, 255, 0.87)',
      borderColor: 'rgba(255, 255, 255, 0.38)',
    }),
  };
}

export function wingmanExampleChipsStackSx() {
  return {
    mb: 0.5,
    alignItems: 'flex-start',
  };
}

export function wingmanOutlinedDismissSx(theme) {
  return {
    alignSelf: 'flex-start',
    ...theme.applyStyles('dark', {
      color: 'rgba(255, 255, 255, 0.87)',
      borderColor: 'rgba(255, 255, 255, 0.38)',
    }),
  };
}

export function wingmanZeroResultsActionsSx(theme) {
  return {
    width: '100%',
    textAlign: 'center',
    ...theme.applyStyles('dark', {
      '& .MuiButton-root': {
        color: 'rgba(255, 255, 255, 0.87)',
      },
    }),
  };
}

export function wingmanViewAllButtonSx(theme) {
  return {
    alignSelf: 'flex-start',
    ...theme.applyStyles('dark', {
      color: 'rgba(255, 255, 255, 0.92)',
    }),
  };
}

export function wingmanMobileFooterChipsSx(theme) {
  return {
    [theme.breakpoints.down('sm')]: {
      '@media (max-height: 640px)': {
        display: 'none',
      },
    },
  };
}

export function wingmanMobileSheetPaperSx(theme) {
  return {
    maxHeight: '90dvh',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    [theme.breakpoints.down('sm')]: {
      '@media (max-height: 640px)': {
        maxHeight: '100dvh',
      },
    },
  };
}