import { screen, within } from '@testing-library/react';

import { mockViewport } from './roster-screen-fixture';

export function rosterToolbar() {
  return screen.getByRole('toolbar', { name: 'Roster toolbar' });
}

/** Default page tests assume laptop toolbar controls. */
export function ensureDesktopRosterViewport() {
  mockViewport(1280);
}

export async function openRosterFilters(user) {
  ensureDesktopRosterViewport();
  const bar = rosterToolbar();
  const buttons = within(bar).getAllByRole('button', { name: /^Filters/ });
  await user.click(buttons[buttons.length - 1]);
  return screen.findByRole('dialog', { name: 'Filters' });
}

export async function closeRosterFilters(user) {
  const dialog = screen.queryByRole('dialog', { name: 'Filters' });
  if (!dialog) {
    return;
  }
  const done = within(dialog).queryByRole('button', { name: 'Done' });
  if (done) {
    await user.click(done);
    return;
  }
  const show = within(dialog).queryByRole('button', { name: /^Show \d+ pairs$/ });
  if (show) {
    await user.click(show);
  }
}

export async function chooseViewPreset(user, label) {
  ensureDesktopRosterViewport();
  const bar = rosterToolbar();
  const viewGroup = within(bar).queryByRole('group', { name: 'View' });
  if (viewGroup) {
    await user.click(within(viewGroup).getByRole('button', { name: label }));
    return;
  }
  await user.click(within(bar).getByRole('combobox', { name: 'View' }));
  await user.click(await screen.findByRole('option', { name: label }));
}

/** @deprecated use chooseViewPreset */
export const chooseColumns = chooseViewPreset;

export async function chooseIssuesOnly(user) {
  ensureDesktopRosterViewport();
  const bar = rosterToolbar();
  await user.click(within(bar).getByRole('button', { name: /^Issues / }));
}

export async function chooseAllPairs(user) {
  const bar = rosterToolbar();
  await user.click(within(bar).getByRole('button', { name: /^All / }));
}

export async function toggleNoGuardian(user) {
  ensureDesktopRosterViewport();
  const toggle = within(rosterToolbar()).getByRole('button', { name: 'No guardian' });
  await user.click(toggle);
}

export function trainingViewContext() {
  return screen.getByRole('region', { name: 'Training view filters' });
}

export function mailCallViewContext() {
  return screen.getByRole('region', { name: 'Mail Call view filters' });
}

export async function setCrewFilter(user, optionName) {
  const filters = await openRosterFilters(user);
  if (optionName === 'Any crew' || optionName === 'All Passengers') {
    const passengers = within(filters).getByRole('combobox', { name: 'Passengers' });
    await user.click(passengers);
    await user.click(await screen.findByRole('option', { name: optionName }));
  } else {
    const crew = within(filters).getByRole('combobox', { name: 'Crew' });
    await user.click(crew);
    await user.click(await screen.findByRole('option', { name: optionName }));
  }
  await closeRosterFilters(user);
}

export async function resetRosterFilters(user) {
  const clearAll = screen.queryByRole('button', { name: 'Clear all' });
  if (clearAll) {
    await user.click(clearAll);
    return;
  }
  const clear = screen.queryByRole('button', { name: 'Clear' });
  if (clear) {
    await user.click(clear);
  }
}

export function viewGroup() {
  const bar = rosterToolbar();
  return within(bar).getByRole('group', { name: 'View' });
}

export function viewButton(label) {
  ensureDesktopRosterViewport();
  const bar = rosterToolbar();
  const group = within(bar).queryByRole('group', { name: 'View' });
  if (group) {
    return within(group).getByRole('button', { name: label });
  }
  return within(bar).getByRole('combobox', { name: 'View' });
}

export function sortCombobox() {
  ensureDesktopRosterViewport();
  return within(rosterToolbar()).getByRole('combobox', { name: 'Sort by' });
}

export async function setPlaneFilter(user, planeOption) {
  const filters = await openRosterFilters(user);
  await user.click(within(filters).getByRole('combobox', { name: 'Plane' }));
  await user.click(await screen.findByRole('option', { name: planeOption }));
  await closeRosterFilters(user);
}

export async function setGuardiansFocus(user, enabled) {
  const button = within(trainingViewContext()).getByRole('button', { name: 'Guardians focus' });
  const pressed = button.getAttribute('aria-pressed') === 'true';
  if (pressed !== enabled) {
    await user.click(button);
  }
}

export async function toggleMissingMailOnly(user) {
  const button = within(mailCallViewContext()).getByRole('button', { name: 'Missing mail only' });
  await user.click(button);
}

export async function openCrewFilterOptions(user) {
  const filters = await openRosterFilters(user);
  await user.click(within(filters).getByRole('combobox', { name: 'Crew' }));
  return filters;
}