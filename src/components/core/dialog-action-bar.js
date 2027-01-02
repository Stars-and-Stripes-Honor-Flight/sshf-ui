'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import DialogActions from '@mui/material/DialogActions';
import FormHelperText from '@mui/material/FormHelperText';

function dialogActionsSx(theme) {
  return {
    px: theme.spacing(3),
    pb: theme.spacing(2),
    pt: theme.spacing(1),
    gap: theme.spacing(1),
    flexDirection: 'column',
    alignItems: 'stretch',
  };
}

function buttonRowSx(theme) {
  return {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: theme.spacing(1),
    width: '100%',
  };
}

function helperSx(theme) {
  return {
    m: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: theme.spacing(0.5),
    textAlign: 'right',
  };
}

/**
 * Dialog footer: Cancel immediately left of the primary action on one right-aligned row,
 * with optional helper copy on its own line below (not inside the button row).
 *
 * @param {object} props
 * @param {React.ReactNode} props.cancel Cancel button node (render props yourself for sx/disabled).
 * @param {React.ReactNode} props.primary Primary action button node.
 * @param {React.ReactNode} [props.helper] Optional helper below the button row.
 * @param {object|array} [props.sx] Extra `DialogActions` sx.
 */
export function DialogActionBar({ cancel, primary, helper, sx }) {
  return (
    <DialogActions sx={[(theme) => dialogActionsSx(theme), ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}>
      <Box sx={(theme) => buttonRowSx(theme)}>
        {cancel}
        {primary}
      </Box>
      {helper}
    </DialogActions>
  );
}

/**
 * Right-aligned helper line for {@link DialogActionBar} (uses `FormHelperText`).
 *
 * @param {object} props
 * @param {string} [props.id]
 * @param {React.ReactNode} props.children
 * @param {object|array} [props.sx]
 */
export function DialogActionHelper({ id, children, sx }) {
  return (
    <FormHelperText id={id} sx={[(theme) => helperSx(theme), ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}>
      {children}
    </FormHelperText>
  );
}