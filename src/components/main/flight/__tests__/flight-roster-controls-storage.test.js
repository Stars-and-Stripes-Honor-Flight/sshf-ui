import {
  DEFAULT_ROSTER_CONTROLS,
  getFlightRosterControlsStorageKey,
  loadFlightRosterControls,
  saveFlightRosterControls,
  resetFlightRosterControls,
  ROSTER_CONTROLS_SCHEMA_VERSION,
} from '../flight-roster-controls-storage';

describe('flight-roster-controls-storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('getFlightRosterControlsStorageKey', () => {
    test('includes flight id and version in key', () => {
      expect(getFlightRosterControlsStorageKey('flight-abc')).toBe(
        'sshf.flightRosterControls.v1.flight-abc'
      );
    });

    test('different flight ids produce different keys', () => {
      expect(getFlightRosterControlsStorageKey('a')).not.toBe(
        getFlightRosterControlsStorageKey('b')
      );
    });
  });

  describe('loadFlightRosterControls', () => {
    test('returns defaults when key is missing', () => {
      expect(loadFlightRosterControls('missing-flight')).toEqual(DEFAULT_ROSTER_CONTROLS);
    });

    test('returns defaults when flight id is empty', () => {
      expect(loadFlightRosterControls('')).toEqual(DEFAULT_ROSTER_CONTROLS);
      expect(loadFlightRosterControls(null)).toEqual(DEFAULT_ROSTER_CONTROLS);
    });

    test('returns defaults for invalid JSON', () => {
      localStorage.setItem(getFlightRosterControlsStorageKey('bad-json'), '{not json');
      expect(loadFlightRosterControls('bad-json')).toEqual(DEFAULT_ROSTER_CONTROLS);
    });

    test('loads saved controls', () => {
      saveFlightRosterControls('flight-1', {
        nameFilter: 'smith',
        statusFilter: 'issues',
        busFilter: 'Bus 2',
        assignedCallerFilter: 'Jane Doe',
        sortBy: 'seat',
      });

      expect(loadFlightRosterControls('flight-1')).toEqual(
        expect.objectContaining({
          nameFilter: 'smith',
          statusFilter: 'issues',
          busFilter: 'Bus 2',
          planeFilter: 'all',
          assignedCallerFilter: 'Jane Doe',
          sortBy: 'seat',
          noGuardianOnly: false,
          trainingTypeFilter: [],
          trainingGuardiansFocus: true,
          missingMailOnly: false,
          mailCallVeteransFocus: true,
        })
      );
    });

    test('round-trips the plane filter and coerces invalid values to all', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        planeFilter: 'Bravo',
      });
      expect(loadFlightRosterControls('flight-1').planeFilter).toBe('Bravo');

      localStorage.setItem(
        getFlightRosterControlsStorageKey('flight-bad-plane'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          planeFilter: 'Delta',
        })
      );
      expect(loadFlightRosterControls('flight-bad-plane').planeFilter).toBe('all');
    });

    test('defaults plane filter for legacy saved controls', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('legacy-plane'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          nameFilter: '',
          statusFilter: 'all',
          busFilter: 'all',
          assignedCallerFilter: 'all',
          sortBy: 'name',
          noGuardianOnly: false,
        })
      );

      expect(loadFlightRosterControls('legacy-plane').planeFilter).toBe('all');
    });

    test('round-trips the training type filter and guardians focus', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        trainingTypeFilter: ['Web', 'Alt'],
        trainingGuardiansFocus: false,
      });

      const loaded = loadFlightRosterControls('flight-1');
      expect(loaded.trainingTypeFilter).toEqual(['Web', 'Alt']);
      expect(loaded.trainingGuardiansFocus).toBe(false);
    });

    test('defaults training controls for legacy saved controls', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('legacy-training'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          nameFilter: '',
          statusFilter: 'all',
          busFilter: 'all',
          assignedCallerFilter: 'all',
          sortBy: 'name',
          noGuardianOnly: false,
        })
      );

      const loaded = loadFlightRosterControls('legacy-training');
      expect(loaded.trainingTypeFilter).toEqual([]);
      expect(loaded.trainingGuardiansFocus).toBe(true);
    });

    test('drops invalid training type filter values', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('flight-bad-training'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          trainingTypeFilter: ['Web', 3, '', 'Alt'],
          trainingGuardiansFocus: 'yes',
        })
      );

      const loaded = loadFlightRosterControls('flight-bad-training');
      expect(loaded.trainingTypeFilter).toEqual(['Web', 'Alt']);
      expect(loaded.trainingGuardiansFocus).toBe(true);
    });

    test('round-trips the No guardian filter', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        noGuardianOnly: true,
      });

      expect(loadFlightRosterControls('flight-1').noGuardianOnly).toBe(true);
    });

    test('defaults noGuardianOnly to false for legacy saved controls', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('legacy'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          nameFilter: 'smith',
          statusFilter: 'issues',
          busFilter: 'all',
          assignedCallerFilter: 'all',
          sortBy: 'name',
        })
      );

      expect(loadFlightRosterControls('legacy').noGuardianOnly).toBe(false);
    });

    test('coerces a non-boolean noGuardianOnly value to false', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('flight-bad-flag'),
        JSON.stringify({
          ...DEFAULT_ROSTER_CONTROLS,
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          noGuardianOnly: 'yes',
        })
      );

      expect(loadFlightRosterControls('flight-bad-flag').noGuardianOnly).toBe(false);
    });

    test('persists flight group sort option', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        sortBy: 'group',
      });

      expect(loadFlightRosterControls('flight-1').sortBy).toBe('group');
    });

    test('persists med experience sort option', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        sortBy: 'medExprnc',
      });

      expect(loadFlightRosterControls('flight-1').sortBy).toBe('medExprnc');
    });

    test('per-flight storage does not collide', () => {
      saveFlightRosterControls('flight-a', {
        ...DEFAULT_ROSTER_CONTROLS,
        nameFilter: 'alpha',
        sortBy: 'bus',
      });
      saveFlightRosterControls('flight-b', {
        ...DEFAULT_ROSTER_CONTROLS,
        nameFilter: 'beta',
        sortBy: 'seat',
      });

      expect(loadFlightRosterControls('flight-a').nameFilter).toBe('alpha');
      expect(loadFlightRosterControls('flight-a').sortBy).toBe('bus');
      expect(loadFlightRosterControls('flight-b').nameFilter).toBe('beta');
      expect(loadFlightRosterControls('flight-b').sortBy).toBe('seat');
    });

    test('coerces invalid enum fields to defaults', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('flight-invalid'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          nameFilter: 123,
          statusFilter: 'bogus',
          busFilter: null,
          assignedCallerFilter: undefined,
          sortBy: 'invalid',
        })
      );

      expect(loadFlightRosterControls('flight-invalid')).toEqual(DEFAULT_ROSTER_CONTROLS);
    });

    test('handles localStorage read errors gracefully', () => {
      const originalGetItem = Storage.prototype.getItem;
      Storage.prototype.getItem = jest.fn(() => {
        throw new Error('Storage error');
      });

      expect(loadFlightRosterControls('flight-1')).toEqual(DEFAULT_ROSTER_CONTROLS);

      Storage.prototype.getItem = originalGetItem;
    });
  });

  describe('saveFlightRosterControls', () => {
    test('persists JSON with schema version', () => {
      saveFlightRosterControls('flight-1', DEFAULT_ROSTER_CONTROLS);

      const raw = localStorage.getItem(getFlightRosterControlsStorageKey('flight-1'));
      expect(JSON.parse(raw)).toEqual({
        version: ROSTER_CONTROLS_SCHEMA_VERSION,
        ...DEFAULT_ROSTER_CONTROLS,
      });
    });

    test('no-ops when flight id is missing', () => {
      saveFlightRosterControls('', { ...DEFAULT_ROSTER_CONTROLS, nameFilter: 'x' });
      expect(localStorage.length).toBe(0);
    });

    test('handles localStorage write errors gracefully', () => {
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = jest.fn(() => {
        throw new Error('Storage error');
      });

      expect(() =>
        saveFlightRosterControls('flight-1', { ...DEFAULT_ROSTER_CONTROLS, sortBy: 'bus' })
      ).not.toThrow();

      Storage.prototype.setItem = originalSetItem;
    });
  });

  describe('resetFlightRosterControls', () => {
    test('writes defaults to localStorage and returns them', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        nameFilter: 'smith',
        sortBy: 'seat',
        statusFilter: 'issues',
        planeFilter: 'Alpha',
      });

      expect(resetFlightRosterControls('flight-1')).toEqual(DEFAULT_ROSTER_CONTROLS);
      expect(loadFlightRosterControls('flight-1')).toEqual(DEFAULT_ROSTER_CONTROLS);
    });

    test('no-ops when flight id is missing', () => {
      expect(resetFlightRosterControls('')).toEqual(DEFAULT_ROSTER_CONTROLS);
      expect(localStorage.length).toBe(0);
    });
  });

  describe('missing mail only (issue #284)', () => {
    test('defaults missingMailOnly to false for a new flight and for legacy saved controls', () => {
      expect(loadFlightRosterControls('flight-mail').missingMailOnly).toBe(false);

      localStorage.setItem(
        getFlightRosterControlsStorageKey('legacy-mail'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          nameFilter: 'smith',
          noGuardianOnly: true,
        })
      );

      expect(loadFlightRosterControls('legacy-mail').missingMailOnly).toBe(false);
      expect(loadFlightRosterControls('legacy-mail').noGuardianOnly).toBe(true);
    });

    test('round-trips missingMailOnly per flight', () => {
      saveFlightRosterControls('flight-a', {
        ...DEFAULT_ROSTER_CONTROLS,
        missingMailOnly: true,
      });
      saveFlightRosterControls('flight-b', {
        ...DEFAULT_ROSTER_CONTROLS,
        missingMailOnly: false,
      });

      expect(loadFlightRosterControls('flight-a').missingMailOnly).toBe(true);
      expect(loadFlightRosterControls('flight-b').missingMailOnly).toBe(false);
      expect(loadFlightRosterControls('flight-a').nameFilter).toBe('');
    });

    test('coerces a non-boolean missingMailOnly value to false', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('flight-bad-mail'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          missingMailOnly: 'yes',
        })
      );

      expect(loadFlightRosterControls('flight-bad-mail').missingMailOnly).toBe(false);
    });

    test('reset clears missingMailOnly', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        missingMailOnly: true,
        nameFilter: 'smith',
      });

      expect(resetFlightRosterControls('flight-1').missingMailOnly).toBe(false);
      expect(loadFlightRosterControls('flight-1').missingMailOnly).toBe(false);
    });
  });

  describe('mail call veterans focus', () => {
    test('defaults mailCallVeteransFocus to true for a new flight and for legacy saved controls', () => {
      expect(loadFlightRosterControls('flight-mail-focus').mailCallVeteransFocus).toBe(true);

      localStorage.setItem(
        getFlightRosterControlsStorageKey('legacy-mail-focus'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          nameFilter: 'smith',
        })
      );

      expect(loadFlightRosterControls('legacy-mail-focus').mailCallVeteransFocus).toBe(true);
    });

    test('round-trips mailCallVeteransFocus per flight', () => {
      saveFlightRosterControls('flight-a', {
        ...DEFAULT_ROSTER_CONTROLS,
        mailCallVeteransFocus: false,
      });
      saveFlightRosterControls('flight-b', {
        ...DEFAULT_ROSTER_CONTROLS,
        mailCallVeteransFocus: true,
      });

      expect(loadFlightRosterControls('flight-a').mailCallVeteransFocus).toBe(false);
      expect(loadFlightRosterControls('flight-b').mailCallVeteransFocus).toBe(true);
    });

    test('coerces a non-boolean mailCallVeteransFocus value to true', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('flight-bad-mail-focus'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          mailCallVeteransFocus: 'no',
        })
      );

      expect(loadFlightRosterControls('flight-bad-mail-focus').mailCallVeteransFocus).toBe(true);
    });

    test('reset restores mailCallVeteransFocus to true', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        mailCallVeteransFocus: false,
        nameFilter: 'smith',
      });

      expect(resetFlightRosterControls('flight-1').mailCallVeteransFocus).toBe(true);
      expect(loadFlightRosterControls('flight-1').mailCallVeteransFocus).toBe(true);
    });
  });

  describe('crew filter (issue #240)', () => {
    test('defaults crewFilter to all for a new flight and for legacy saved controls', () => {
      expect(DEFAULT_ROSTER_CONTROLS.crewFilter).toBe('all');
      expect(loadFlightRosterControls('flight-crew').crewFilter).toBe('all');

      localStorage.setItem(
        getFlightRosterControlsStorageKey('legacy-crew'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          nameFilter: 'smith',
          busFilter: 'Alpha1',
        })
      );
      expect(loadFlightRosterControls('legacy-crew').crewFilter).toBe('all');
      expect(loadFlightRosterControls('legacy-crew').nameFilter).toBe('smith');
    });

    test('coerces an unknown crew filter to all', () => {
      localStorage.setItem(
        getFlightRosterControlsStorageKey('bad-crew'),
        JSON.stringify({
          version: ROSTER_CONTROLS_SCHEMA_VERSION,
          crewFilter: 'Pilot',
        })
      );
      expect(loadFlightRosterControls('bad-crew').crewFilter).toBe('all');
    });

    test('round-trips a crew position and reset clears it', () => {
      saveFlightRosterControls('flight-1', {
        ...DEFAULT_ROSTER_CONTROLS,
        crewFilter: 'Tour Lead',
      });
      expect(loadFlightRosterControls('flight-1').crewFilter).toBe('Tour Lead');

      expect(resetFlightRosterControls('flight-1').crewFilter).toBe('all');
      expect(loadFlightRosterControls('flight-1').crewFilter).toBe('all');
    });
  });
});
