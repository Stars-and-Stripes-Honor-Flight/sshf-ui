import { formLabelClasses } from '@mui/material/FormLabel';

const focusedLabelColor = { color: 'var(--mui-palette-primary-text)' };

export const MuiFormLabel = {
  styleOverrides: {
    root: {
      color: 'var(--mui-palette-text-primary)',
      fontSize: '0.875rem',
      fontWeight: 500,
      [`&.${formLabelClasses.focused}`]: focusedLabelColor,
      '&.MuiFormLabel-colorPrimary.Mui-focused': focusedLabelColor,
    },
    focused: focusedLabelColor,
  },
};