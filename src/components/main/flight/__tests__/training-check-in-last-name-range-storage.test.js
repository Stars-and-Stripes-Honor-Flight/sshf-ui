import {
  DEFAULT_TRAINING_LAST_NAME_RANGE,
  loadTrainingLastNameRange,
  saveTrainingLastNameRange,
  TRAINING_LAST_NAME_RANGE_STORAGE_KEY,
} from '../training-check-in-helpers';

describe('Training check-in last-name range persistence (#280)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('uses a global storage key that is not scoped to a flight id', () => {
    expect(TRAINING_LAST_NAME_RANGE_STORAGE_KEY).toBe('sshf.trainingCheckIn.lastNameRange');
    expect(TRAINING_LAST_NAME_RANGE_STORAGE_KEY).not.toMatch(/flight/i);
  });

  test('defaults to From A and To Z when nothing is stored', () => {
    expect(DEFAULT_TRAINING_LAST_NAME_RANGE).toEqual({ from: 'A', to: 'Z' });
    expect(loadTrainingLastNameRange()).toEqual({ from: 'A', to: 'Z' });
  });

  test('round-trips a saved From–To range through localStorage', () => {
    saveTrainingLastNameRange({ from: 'C', to: 'M' });

    expect(JSON.parse(localStorage.getItem(TRAINING_LAST_NAME_RANGE_STORAGE_KEY))).toEqual({
      from: 'C',
      to: 'M',
    });
    expect(loadTrainingLastNameRange()).toEqual({ from: 'C', to: 'M' });
  });

  test('falls back to A–Z when stored JSON is missing, corrupted, non-A–Z, or inverted', () => {
    expect(loadTrainingLastNameRange()).toEqual({ from: 'A', to: 'Z' });

    localStorage.setItem(TRAINING_LAST_NAME_RANGE_STORAGE_KEY, '{not json');
    expect(loadTrainingLastNameRange()).toEqual({ from: 'A', to: 'Z' });

    localStorage.setItem(TRAINING_LAST_NAME_RANGE_STORAGE_KEY, JSON.stringify({ from: '1', to: 'Z' }));
    expect(loadTrainingLastNameRange()).toEqual({ from: 'A', to: 'Z' });

    localStorage.setItem(TRAINING_LAST_NAME_RANGE_STORAGE_KEY, JSON.stringify({ from: 'AA', to: 'Z' }));
    expect(loadTrainingLastNameRange()).toEqual({ from: 'A', to: 'Z' });

    localStorage.setItem(TRAINING_LAST_NAME_RANGE_STORAGE_KEY, JSON.stringify({ from: 'M', to: 'C' }));
    expect(loadTrainingLastNameRange()).toEqual({ from: 'A', to: 'Z' });

    localStorage.setItem(TRAINING_LAST_NAME_RANGE_STORAGE_KEY, JSON.stringify({ from: 'C' }));
    expect(loadTrainingLastNameRange()).toEqual({ from: 'A', to: 'Z' });
  });
});
