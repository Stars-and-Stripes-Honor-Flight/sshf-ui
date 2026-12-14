import { VET_TYPES } from '@/lib/review/constants';

/** URL-backed waitlist grid controls (Phase B / #382). */

export const WAITLIST_PAGE_SIZE = 100;

export const WAITLIST_CONFLICT_OPTIONS = [
  { value: '', label: 'All conflicts' },
  ...VET_TYPES.map((type) => ({ value: type, label: type })),
];

export const WAITLIST_STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'Active', label: 'Active' },
  { value: 'Future-Fall', label: 'Future-Fall' },
  { value: 'Future-Spring', label: 'Future-Spring' },
  { value: 'Future-PostRestriction', label: 'Future-PostRestriction' },
];

const CONFLICT_LABELS = Object.fromEntries(
  WAITLIST_CONFLICT_OPTIONS.filter((option) => option.value).map((option) => [option.value, option.label])
);
const STATUS_LABELS = Object.fromEntries(
  WAITLIST_STATUS_OPTIONS.filter((option) => option.value).map((option) => [option.value, option.label])
);

export function waitlistConflictLabel(value) {
  return CONFLICT_LABELS[value] || value;
}

export function waitlistStatusLabel(value) {
  return STATUS_LABELS[value] || value;
}

function serializeOptional(value) {
  if (value == null || value === '') {
    return '';
  }
  return String(value);
}

export const WAITLIST_GRID_CONTROLS = {
  type: { defaultValue: 'veterans' },
  page: {
    defaultValue: 0,
    parse(pageParam) {
      if (pageParam == null || pageParam === '') {
        return 0;
      }
      const parsed = Number.parseInt(pageParam, 10);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return 0;
      }
      return parsed;
    },
    serialize: (value) => String(value),
  },
  q: {
    defaultValue: '',
    parse: (raw) => (raw == null ? '' : raw),
    serialize: serializeOptional,
  },
  vet_type: {
    defaultValue: '',
    parse: (raw) => (raw == null ? '' : raw),
    serialize: serializeOptional,
  },
  group: {
    defaultValue: '',
    parse: (raw) => (raw == null ? '' : raw),
    serialize: serializeOptional,
  },
  status: {
    defaultValue: '',
    parse: (raw) => (raw == null ? '' : raw),
    serialize: serializeOptional,
  },
};

export function countWaitlistActiveFilters({ waitlistType, q, vet_type, group, status }) {
  let count = 0;
  if (q?.trim()) count += 1;
  if (status) count += 1;
  if (waitlistType === 'veterans') {
    if (vet_type) count += 1;
    if (group) count += 1;
  }
  return count;
}

export function waitlistHasActiveFilters({ q, vet_type, group, status }) {
  return Boolean(q?.trim()) || Boolean(vet_type) || Boolean(group) || Boolean(status);
}