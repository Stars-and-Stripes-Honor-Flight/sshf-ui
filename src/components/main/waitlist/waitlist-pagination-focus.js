/**
 * Restore keyboard focus to a waitlist pagination control after a refetch, with
 * fallbacks when the control used became disabled.
 *
 * @param {HTMLElement | null | undefined} control
 */
export function restoreWaitlistPaginationFocus(control) {
  if (!(control instanceof HTMLElement)) {
    return;
  }

  const root = control.closest('.MuiTablePagination-root');
  if (!root) {
    control.focus();
    return;
  }

  const combobox = root.querySelector('[role="combobox"]');
  const buttons = [...root.querySelectorAll('button')];
  const prev =
    buttons.find((button) => button.getAttribute('aria-label') === 'Go to previous page') ||
    buttons.find((button) => button.textContent?.trim() === 'Prev');
  const next =
    buttons.find((button) => button.getAttribute('aria-label') === 'Go to next page') ||
    buttons.find((button) => button.textContent?.trim() === 'Next');

  const isRowsSelect = control === combobox || control.getAttribute('role') === 'combobox';
  if (isRowsSelect) {
    combobox?.focus();
    return;
  }

  const label = control.getAttribute('aria-label');
  const text = control.textContent?.trim();
  const usedNext = label === 'Go to next page' || text === 'Next';
  const usedPrev = label === 'Go to previous page' || text === 'Prev';

  if (usedNext) {
    if (next && !next.disabled) {
      next.focus();
    } else if (prev) {
      prev.focus();
    } else {
      combobox?.focus();
    }
    return;
  }

  if (usedPrev) {
    if (prev && !prev.disabled) {
      prev.focus();
    } else if (next && !next.disabled) {
      next.focus();
    } else {
      combobox?.focus();
    }
    return;
  }

  if (!control.disabled) {
    control.focus();
  }
}

/**
 * @param {Event} event
 * @returns {HTMLElement | null}
 */
export function waitlistPaginationComboboxFromEvent(event) {
  const target = event?.target;
  if (!(target instanceof HTMLElement)) {
    return null;
  }
  const root = target.closest('.MuiTablePagination-root');
  if (!root) {
    return null;
  }
  const combobox = root.querySelector('[role="combobox"]');
  return combobox instanceof HTMLElement ? combobox : null;
}