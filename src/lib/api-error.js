import { toast } from '@/components/core/toaster';

/**
 * Message a caller should show after ApiClient throws.
 * A 403 already carries friendlyForbiddenMessage. Other failures use the
 * caller's fallback so raw backend text stays off the screen.
 */
export function apiErrorMessage(error, fallback) {
  if (error?.status === 403 && typeof error.message === 'string' && error.message.trim()) {
    return error.message;
  }
  if (typeof fallback === 'string' && fallback) {
    return fallback;
  }
  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

/** Toast one user-facing message for an action. Load screens use ErrorState instead. */
export function reportApiError(error, fallback) {
  toast.error(apiErrorMessage(error, fallback));
}

export function recordLoadTitle(error, noun) {
  const label = noun.charAt(0).toUpperCase() + noun.slice(1);
  if (error?.status === 404) {
    return `${label} not found`;
  }
  return `Couldn't load this ${noun}`;
}

export function recordLoadMessage(error, noun) {
  if (error?.status === 404) {
    return `This ${noun} is not in the system.`;
  }
  if (error?.status === 403) {
    return apiErrorMessage(error, 'You are not authorized to perform this action.');
  }
  return `Something went wrong while loading this ${noun}.`;
}
