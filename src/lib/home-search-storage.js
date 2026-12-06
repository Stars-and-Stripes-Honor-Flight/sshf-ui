/**
 * Browser storage for home-page saved structured searches.
 * Mirrors query-storage.js: localStorage with sessionStorage fallback.
 */

const SEEDED_SEARCHES = [
  {
    name: 'Active veterans without a flight',
    query: {
      types: ['Veteran'],
      conditions: [
        { field: 'flight.status', op: 'is', value: 'Active' },
        { field: 'flight.id', op: 'is_empty' },
      ],
      limit: 25,
    },
  },
  {
    name: 'Active WWII & Korea veterans without a flight',
    query: {
      types: ['Veteran'],
      conditions: [
        { field: 'flight.status', op: 'is', value: 'Active' },
        { field: 'vet_type', op: 'is', value: ['WWII', 'Korea'] },
        { field: 'flight.id', op: 'is_empty' },
      ],
      limit: 25,
    },
  },
  {
    name: 'Active veterans without a guardian',
    query: {
      types: ['Veteran'],
      conditions: [
        { field: 'flight.status', op: 'is', value: 'Active' },
        { field: 'guardian.id', op: 'is_empty' },
      ],
      limit: 25,
    },
  },
  {
    name: 'Active guardians not yet paired',
    query: {
      types: ['Guardian'],
      conditions: [
        { field: 'flight.status', op: 'is', value: 'Active' },
        { field: 'veteran.pairings.id', op: 'is_empty' },
      ],
      limit: 25,
    },
  },
];

const STORAGE_KEY = 'sshf-saved-home-searches';
const FLAG_KEY = 'sshf-home-searches-seeded';

const tryStorage = (storageType, operation) => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const storage = storageType === 'local' ? localStorage : sessionStorage;
    return operation(storage);
  } catch (error) {
    console.error(`Storage operation failed (${storageType}):`, error);
    return null;
  }
};

const persistList = (searches) => {
  const savedToLocal = tryStorage('local', (storage) => {
    storage.setItem(STORAGE_KEY, JSON.stringify(searches));
    return true;
  });

  if (!savedToLocal) {
    tryStorage('session', (storage) => {
      storage.setItem(STORAGE_KEY, JSON.stringify(searches));
      return true;
    });
  }
};

const setFlag = () => {
  const savedToLocal = tryStorage('local', (storage) => {
    storage.setItem(FLAG_KEY, '1');
    return true;
  });
  if (!savedToLocal) {
    tryStorage('session', (storage) => {
      storage.setItem(FLAG_KEY, '1');
      return true;
    });
  }
};

const getFlag = () => {
  const fromLocal = tryStorage('local', (storage) => storage.getItem(FLAG_KEY));
  if (fromLocal) {
    return fromLocal;
  }
  return tryStorage('session', (storage) => storage.getItem(FLAG_KEY));
};

export const getSavedSearches = () => {
  if (typeof window === 'undefined') {
    return [];
  }

  const fromLocal = tryStorage('local', (storage) => {
    const data = storage.getItem(STORAGE_KEY);
    if (!data) {
      return null;
    }
    try {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });

  if (fromLocal) {
    return fromLocal;
  }

  const fromSession = tryStorage('session', (storage) => {
    const data = storage.getItem(STORAGE_KEY);
    if (!data) {
      return null;
    }
    try {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });

  return fromSession || [];
};

export const saveSearch = (name, record) => {
  const searches = getSavedSearches();
  const { rows: _rows, name: _name, ...safeRecord } = record;
  const newSearch = {
    name,
    savedAt: new Date().toISOString(),
    ...safeRecord,
  };

  const existingIndex = searches.findIndex((search) => search.name === name);
  if (existingIndex >= 0) {
    searches[existingIndex] = newSearch;
  } else {
    searches.push(newSearch);
  }

  persistList(searches);
  return searches;
};

export const deleteSearch = (name) => {
  const searches = getSavedSearches();
  const filtered = searches.filter((search) => search.name !== name);
  persistList(filtered);
  return filtered;
};

export const getSeedSearches = () =>
  SEEDED_SEARCHES.map((seed) => ({
    name: seed.name,
    text: '',
    query: seed.query,
    selector: null,
    catalogVersion: null,
    savedAt: new Date().toISOString(),
  }));

export const initializeSearchesIfEmpty = () => {
  const existing = getSavedSearches();
  if (existing.length > 0) {
    setFlag();
    return existing;
  }

  if (getFlag() === '1') {
    return [];
  }

  const seeds = getSeedSearches();
  const savedToLocal = tryStorage('local', (storage) => {
    storage.setItem(STORAGE_KEY, JSON.stringify(seeds));
    storage.setItem(FLAG_KEY, '1');
    return true;
  });

  if (!savedToLocal) {
    const savedToSession = tryStorage('session', (storage) => {
      storage.setItem(STORAGE_KEY, JSON.stringify(seeds));
      storage.setItem(FLAG_KEY, '1');
      return true;
    });
    if (!savedToSession) {
      return [];
    }
  }

  return seeds;
};