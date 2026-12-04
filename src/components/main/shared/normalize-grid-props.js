const BREAKPOINTS = ['xs', 'sm', 'md', 'lg', 'xl'];

/**
 * Maps legacy Grid2 breakpoint props on gridProps to MUI 6 `size={{ … }}`.
 */
export function normalizeGridProps(gridProps = {}) {
  if (!gridProps || gridProps.size) {
    return gridProps || {};
  }

  const size = {};
  let hasLegacy = false;

  for (const breakpoint of BREAKPOINTS) {
    if (gridProps[breakpoint] != null) {
      size[breakpoint] = gridProps[breakpoint];
      hasLegacy = true;
    }
  }

  if (!hasLegacy) {
    return gridProps;
  }

  const { xs, sm, md, lg, xl, ...rest } = gridProps;
  return { ...rest, size };
}