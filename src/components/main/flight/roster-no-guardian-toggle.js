'use client';

import * as React from 'react';

import { RosterFilterToggleButton } from '@/components/main/flight/roster-filter-toggle-button';

export function RosterNoGuardianToggle({ active, onChange, sx }) {
  return (
    <RosterFilterToggleButton active={active} onChange={onChange} aria-label="No guardian" sx={sx}>
      No guardian
    </RosterFilterToggleButton>
  );
}