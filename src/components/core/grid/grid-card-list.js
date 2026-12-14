'use client';

import * as React from 'react';
import Box from '@mui/material/Box';

/** Card list for viewports below 900px. Renders a real `ul` / `li` list. */
export function GridCardList({ label = 'Results', children }) {
  return (
    <Box
      component="ul"
      aria-label={label}
      sx={{
        listStyle: 'none',
        m: 0,
        p: { xs: 1.5, md: 2 },
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        minWidth: 0,
      }}
    >
      {React.Children.map(children, (child, index) => (
        <Box component="li" key={child?.key ?? index} sx={{ listStyle: 'none', minWidth: 0 }}>
          {child}
        </Box>
      ))}
    </Box>
  );
}
