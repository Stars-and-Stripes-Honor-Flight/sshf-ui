/** Min touch height: 44px below md, 40px from md up. */
export const GRID_TOUCH_TARGET_SX = {
  minHeight: { xs: 44, md: 40 },
  minWidth: { xs: 44, md: 40 },
};

/** Apply the touch min-height to outlined inputs and selects. */
export const GRID_TOUCH_FIELD_SX = {
  minHeight: { xs: 44, md: 40 },
  '& .MuiInputBase-root': {
    minHeight: { xs: 44, md: 40 },
  },
};
