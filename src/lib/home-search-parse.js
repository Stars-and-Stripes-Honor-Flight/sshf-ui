// Phase 1 stub. Named exports exist so the new tests load.
// Each function throws until the structured-search parser is implemented.

function notImplemented(name) {
  return () => {
    throw new Error(`${name} is not implemented`);
  };
}

export const parseSearchText = notImplemented('parseSearchText');
export const buildStructuredRequest = notImplemented('buildStructuredRequest');
export const shapeCondition = notImplemented('shapeCondition');
export const validateSavedSearch = notImplemented('validateSavedSearch');
