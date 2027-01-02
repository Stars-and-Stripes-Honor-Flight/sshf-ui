'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import { ArrowUp } from '@phosphor-icons/react/dist/ssr/ArrowUp';

import { WINGMAN_DRAWER_WIDTH_CSS_VAR } from '@/components/main/wingman/wingman-layout';

const barSx = {
  position: 'fixed',
  bottom: 0,
  left: { xs: 0, lg: 'var(--SideNav-width)' },
  right: `var(${WINGMAN_DRAWER_WIDTH_CSS_VAR}, 0px)`,
  padding: 2,
  backgroundColor: 'background.paper',
  borderTop: 1,
  borderColor: 'divider',
  zIndex: 1000,
  backdropFilter: 'blur(20px)',
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: 2,
};

const backToTopSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  color: 'text.secondary',
  textDecoration: 'none',
  fontSize: '0.875rem',
  cursor: 'pointer',
  marginRight: 'auto',
  background: 'none',
  border: 'none',
  padding: 0,
  font: 'inherit',
  '&:hover': {
    color: 'primary.text',
    textDecoration: 'underline',
  },
};

const saveButtonSx = {
  borderRadius: 2,
  fontWeight: 'medium',
  boxShadow: (theme) => theme.shadows[4],
  '--Button-minHeight': { xs: '44px', md: '40px' },
};

/**
 * Fixed save bar shared by the veteran and guardian edit forms.
 * `cancelMinHeight` keeps the veteran Cancel touch target. The guardian
 * Cancel button does not set one. `leading` is the guardian copy action.
 */
export function RecordEditSaveFooter({
  showBackToTop = false,
  onCancel,
  saving = false,
  saveDisabled = false,
  saveDisabledReason = '',
  cancelMinHeight = false,
  leading = null,
}) {
  const cancelSx = {
    borderRadius: 2,
    fontWeight: 'medium',
    ...(cancelMinHeight ? { '--Button-minHeight': { xs: '44px', md: '40px' } } : {}),
  };

  return (
    <Box role="region" aria-label="Save changes" sx={barSx}>
      {leading ? <Box sx={{ mr: showBackToTop ? 0 : 'auto' }}>{leading}</Box> : null}
      {showBackToTop ? (
        <Box
          component="button"
          onClick={(event) => {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          sx={backToTopSx}
        >
          <ArrowUp size={16} />
          Back to Top
        </Box>
      ) : null}
      <Stack direction="row" spacing={2}>
        <Button color="inherit" onClick={onCancel} sx={cancelSx}>
          Cancel
        </Button>
        <Tooltip title={saveDisabledReason} placement="top">
          <span>
            <Button type="submit" variant="contained" disabled={saveDisabled} sx={saveButtonSx}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </span>
        </Tooltip>
      </Stack>
    </Box>
  );
}
