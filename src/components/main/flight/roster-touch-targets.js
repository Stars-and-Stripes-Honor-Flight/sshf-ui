/** Min touch height: 44px on phones, 40px from md up. */
export const TOUCH_TARGET_SX = {
  minHeight: { xs: 44, md: 40 },
};

export const TOUCH_ICON_BUTTON_SX = {
  minWidth: { xs: 44, md: 40 },
  minHeight: { xs: 44, md: 40 },
};

/** Apply touch min-height to outlined inputs and selects (toolbar fields). */
export const TOUCH_FIELD_SX = {
  ...TOUCH_TARGET_SX,
  '& .MuiInputBase-root': {
    minHeight: { xs: 44, md: 40 },
  },
};
