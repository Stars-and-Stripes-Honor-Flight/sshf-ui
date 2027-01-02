'use client';

import * as React from 'react';

/**
 * Sequence guard for overlapping async requests. `next()` starts a request;
 * `isCurrent(seq)` is false after a newer request has started.
 */
export function useRequestSeq() {
  const seqRef = React.useRef(0);

  const next = React.useCallback(() => {
    seqRef.current += 1;
    return seqRef.current;
  }, []);

  const isCurrent = React.useCallback((seq) => seq === seqRef.current, []);

  return { next, isCurrent };
}
