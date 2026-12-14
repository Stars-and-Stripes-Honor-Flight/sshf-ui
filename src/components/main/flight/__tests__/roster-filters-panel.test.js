import React from 'react';
import { render, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { RosterFiltersPanel } from '@/components/main/flight/roster-filters-panel';

function installMatchMedia(matches) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
}

const baseProps = {
  open: true,
  onClose: jest.fn(),
  filteredCount: 4,
  activeSecondaryFilterCount: 1,
  onResetSecondary: jest.fn(),
  scopeIsIssues: false,
  statusFilter: 'all',
  onStatusFilterChange: jest.fn(),
  onCrewFilterChange: jest.fn(),
  assignedCallerFilter: 'all',
  onAssignedCallerFilterChange: jest.fn(),
  callers: [],
  showPlaneFilter: false,
  planeFilter: 'all',
  onPlaneFilterChange: jest.fn(),
  sortBy: 'name',
  onSortByChange: jest.fn(),
  issueTypeOptions: [],
  issueTypeFilter: 'all',
  onIssueTypeFilterChange: jest.fn(),
};

describe('RosterFiltersPanel', () => {
  beforeEach(() => {
    installMatchMedia(true);
  });

  test('disables Passengers when a crew position is selected on mobile', () => {
    render(<RosterFiltersPanel {...baseProps} crewFilter="Photographer" />);

    expect(screen.getByRole('combobox', { name: 'Passengers' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('combobox', { name: 'Crew' })).toHaveTextContent('Photographer');
  });
});