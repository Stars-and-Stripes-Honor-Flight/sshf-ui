import { formLabelClasses } from '@mui/material/FormLabel';

const focusedLabelColor = { color: 'var(--mui-palette-primary-text)' };

export const MuiInputLabel = {
  styleOverrides: {
    root: {
      maxWidth: '100%',
      position: 'static',
      transform: 'none',
      [`&.${formLabelClasses.focused}`]: focusedLabelColor,
      '&.MuiFormLabel-colorPrimary.Mui-focused': focusedLabelColor,
    },
    focused: focusedLabelColor,
  },
};