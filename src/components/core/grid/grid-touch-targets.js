import { controls } from '@/styles/theme/controls';

function tokens(theme) {
  return theme?.controls ?? controls;
}

/** Min touch height: 44px below md, 40px from md up. */
export const GRID_TOUCH_TARGET_SX = (theme) => {
  const size = tokens(theme);
  return {
    minHeight: { xs: size.heightMobile, md: size.height },
    minWidth: { xs: size.minTouchTarget, md: size.height },
  };
};

/** 14px toolbar text shared by segmented controls, Filters, and selects. */
export const GRID_CONTROL_TEXT_SX = (theme) => {
  const size = tokens(theme);
  return {
    fontSize: size.fontSize,
    fontWeight: size.fontWeight,
    lineHeight: 1.25,
    textTransform: 'none',
  };
};

/** Outlined toolbar buttons and selects: 44px below md, 40px from md up. */
export const GRID_TOOLBAR_CONTROL_SX = (theme) => {
  const size = tokens(theme);
  return {
    ...GRID_CONTROL_TEXT_SX(theme),
    boxSizing: 'border-box',
    height: { xs: size.heightMobile, md: size.height },
    minHeight: { xs: size.heightMobile, md: size.height },
    minWidth: { xs: size.minTouchTarget, md: size.height },
    px: size.paddingInline,
    py: 0,
    borderRadius: size.radius,
  };
};

/** Apply the touch min-height and 14px text to outlined inputs and selects. */
export const GRID_TOUCH_FIELD_SX = (theme) => {
  const size = tokens(theme);
  return {
    ...GRID_CONTROL_TEXT_SX(theme),
    minHeight: { xs: size.heightMobile, md: size.height },
    height: { xs: size.heightMobile, md: size.height },
    '--Input-minHeight': { xs: size.heightMobile, md: size.height },
    '& .MuiInputBase-root': {
      minHeight: { xs: size.heightMobile, md: size.height },
      height: { xs: size.heightMobile, md: size.height },
      fontSize: size.fontSize,
    },
    '& .MuiInputBase-input, & .MuiSelect-select': {
      fontSize: size.fontSize,
    },
  };
};
