'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { CaretLeft as CaretLeftIcon } from '@phosphor-icons/react/dist/ssr/CaretLeft';
import { CaretRight as CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';

import { controls } from '@/styles/theme/controls';

const disabledControlSx = {
  '&.Mui-disabled': {
    color: 'text.secondary',
  },
};

const labeledButtonSx = (theme) => {
  const size = theme.controls ?? controls;
  return {
    minHeight: size.minTouchTarget,
    minWidth: size.minTouchTarget,
    fontSize: size.fontSize,
    fontWeight: size.fontWeight,
    px: 2,
    ...disabledControlSx,
  };
};

function iconButtonSx() {
  return {
    '--IconButton-size': '40px',
    ...disabledControlSx,
  };
}

/**
 * Table pagination actions: labelled Prev/Next below md; caret icon buttons at md+.
 */
export function GridPaginationActions(props) {
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down('md'));
  const { count, page, rowsPerPage, onPageChange } = props;

  const backDisabled = page === 0;
  const nextDisabled = count !== -1 ? page >= Math.ceil(count / rowsPerPage) - 1 : false;

  const handleBack = (event) => {
    onPageChange(event, page - 1);
  };

  const handleNext = (event) => {
    onPageChange(event, page + 1);
  };

  if (isCompact) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
        <Button
          type="button"
          variant="outlined"
          size="small"
          onClick={handleBack}
          disabled={backDisabled}
          sx={labeledButtonSx}
        >
          Prev
        </Button>
        <Button
          type="button"
          variant="outlined"
          size="small"
          onClick={handleNext}
          disabled={nextDisabled}
          sx={labeledButtonSx}
        >
          Next
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      <IconButton
        onClick={handleBack}
        disabled={backDisabled}
        aria-label="Go to previous page"
        sx={iconButtonSx}
      >
        <CaretLeftIcon fontSize="var(--fontSize-md)" />
      </IconButton>
      <IconButton onClick={handleNext} disabled={nextDisabled} aria-label="Go to next page" sx={iconButtonSx}>
        <CaretRightIcon fontSize="var(--fontSize-md)" />
      </IconButton>
    </Box>
  );
}
