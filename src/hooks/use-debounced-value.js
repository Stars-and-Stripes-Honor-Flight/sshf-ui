'use client';

import * as React from 'react';

/** Return `value` after it has stayed unchanged for `delay` milliseconds. */
export function useDebouncedValue(value, delay = 250) {
  const [debounced, setDebounced] = React.useState(value);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebounced(value);
    }, delay);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [value, delay]);

  return debounced;
}
