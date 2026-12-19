import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ACTIVITY_PRESET_STORAGE_KEY, ACTIVITY_PRESETS } from '@/components/main/flight/column-configs';
import { useFlightDetailsRosterControls } from '@/components/main/flight/use-flight-details-roster-controls';

const mockReplace = jest.fn((url) => {
  const raw = String(url);
  if (raw.startsWith('?')) {
    window.history.pushState({}, '', raw);
  } else {
    window.history.pushState({}, '', raw);
  }
});

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => ({
    get: (key) => new URLSearchParams(window.location.search).get(key),
    toString: () => new URLSearchParams(window.location.search).toString(),
  }),
}));

function Probe() {
  const {
    activityPreset,
    deferredActivityPreset,
    setActivityPreset,
    handleResetRosterFilters,
    nameFilter,
    setNameFilter,
    rosterUrlValues,
    setRosterUrlValues,
  } = useFlightDetailsRosterControls();
  return (
    <div>
      <span>{`view:${activityPreset}`}</span>
      <span>{`deferred:${deferredActivityPreset}`}</span>
      <span>{`name:${nameFilter}`}</span>
      <span>{`issue:${rosterUrlValues.issue ?? ''}`}</span>
      <button type="button" onClick={() => setActivityPreset(ACTIVITY_PRESETS.APPAREL)}>
        Apparel
      </button>
      <button type="button" onClick={() => setActivityPreset(ACTIVITY_PRESETS.TRAINING)}>
        Training
      </button>
      <button type="button" onClick={() => setActivityPreset(ACTIVITY_PRESETS.OPS)}>
        Ops
      </button>
      <button type="button" onClick={() => setNameFilter('ada')}>
        Filter Ada
      </button>
      <button
        type="button"
        onClick={() =>
          setRosterUrlValues({
            issue: 'veteranMedicalLevel',
            noGuardian: true,
            sort: 'seat',
          })
        }
      >
        Set issue filters
      </button>
      <button type="button" onClick={handleResetRosterFilters}>
        Clear all
      </button>
    </div>
  );
}

describe('useFlightDetailsRosterControls view switches (#462)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    localStorage.clear();
    window.history.pushState({}, '', '/flights/details?id=flight-1');
  });

  test('uses the saved preset for the toolbar and deferred grid when the URL has no view', () => {
    localStorage.setItem(ACTIVITY_PRESET_STORAGE_KEY, ACTIVITY_PRESETS.MAIL_CALL);
    render(<Probe />);

    expect(screen.getByText(`view:${ACTIVITY_PRESETS.MAIL_CALL}`)).toBeInTheDocument();
    expect(screen.getByText(`deferred:${ACTIVITY_PRESETS.MAIL_CALL}`)).toBeInTheDocument();
  });

  test('applies a saved URL view to the deferred preset without waiting on a transition', async () => {
    window.history.pushState({}, '', '/flights/details?id=flight-1&view=mailcall');
    render(<Probe />);

    expect(screen.getByText(`view:${ACTIVITY_PRESETS.MAIL_CALL}`)).toBeInTheDocument();
    expect(screen.getByText(`deferred:${ACTIVITY_PRESETS.MAIL_CALL}`)).toBeInTheDocument();
  });

  test('syncs a local activity preset to the URL and keeps Clear all from changing the view', async () => {
    const user = userEvent.setup();
    render(<Probe />);

    expect(screen.getByText(`view:${ACTIVITY_PRESETS.OPS}`)).toBeInTheDocument();
    expect(screen.getByText(`deferred:${ACTIVITY_PRESETS.OPS}`)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Apparel' }));

    await waitFor(() => {
      expect(screen.getByText(`view:${ACTIVITY_PRESETS.APPAREL}`)).toBeInTheDocument();
      expect(screen.getByText(`deferred:${ACTIVITY_PRESETS.APPAREL}`)).toBeInTheDocument();
    });
    expect(mockReplace).toHaveBeenCalled();
    expect(new URLSearchParams(window.location.search).get('view')).toBe('apparel');

    await user.click(screen.getByRole('button', { name: 'Filter Ada' }));
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    await waitFor(() => {
      expect(screen.getByText('name:')).toBeInTheDocument();
    });
    expect(screen.getByText(`view:${ACTIVITY_PRESETS.APPAREL}`)).toBeInTheDocument();
    expect(screen.getByText(`deferred:${ACTIVITY_PRESETS.APPAREL}`)).toBeInTheDocument();
    expect(new URLSearchParams(window.location.search).get('view')).toBe('apparel');
  });

  test('clears roster filters from the URL when switching views but keeps sort', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/flights/details?id=flight-1&sort=seat');
    render(<Probe />);

    await user.click(screen.getByRole('button', { name: 'Set issue filters' }));
    await waitFor(() => {
      expect(new URLSearchParams(window.location.search).get('issue')).toBe('veteranMedicalLevel');
    });

    await user.click(screen.getByRole('button', { name: 'Training' }));

    await waitFor(() => {
      const params = new URLSearchParams(window.location.search);
      expect(params.get('view')).toBe('training');
      expect(params.get('sort')).toBe('seat');
      expect(params.get('issue')).toBeNull();
      expect(params.get('noGuardian')).toBeNull();
      expect(params.get('id')).toBe('flight-1');
    });
    expect(screen.getByText('issue:all')).toBeInTheDocument();
  });

  test('does not clear filters when re-selecting the active view', async () => {
    const user = userEvent.setup();
    window.history.pushState(
      {},
      '',
      '/flights/details?id=flight-1&view=ops&issue=veteranMedicalLevel&noGuardian=1'
    );
    render(<Probe />);

    await user.click(screen.getByRole('button', { name: 'Ops' }));

    const params = new URLSearchParams(window.location.search);
    expect(params.get('issue')).toBe('veteranMedicalLevel');
    expect(params.get('noGuardian')).toBe('1');
    expect(params.get('view')).toBe('ops');
  });
});
