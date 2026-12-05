// Phase 1 stub. Named exports exist so the new tests load.
// Each function throws until saved-search storage is implemented.

function notImplemented(name) {
  return () => {
    throw new Error(`${name} is not implemented`);
  };
}

export const getSavedSearches = notImplemented('getSavedSearches');
export const saveSearch = notImplemented('saveSearch');
export const deleteSearch = notImplemented('deleteSearch');
export const getSeedSearches = notImplemented('getSeedSearches');
export const initializeSearchesIfEmpty = notImplemented('initializeSearchesIfEmpty');
