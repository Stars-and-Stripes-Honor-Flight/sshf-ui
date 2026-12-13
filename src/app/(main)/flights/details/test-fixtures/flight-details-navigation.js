import { screen } from '@testing-library/react';

export async function openFlightDetailsTab(user, name, { hidden = false } = {}) {
  const tab = await screen.findByRole('tab', { name, hidden });
  await user.click(tab);
}

export async function openStopsAndStatsTab(user, options) {
  await openFlightDetailsTab(user, /Stops & Stats/, options);
}

export async function openAssignmentsTab(user) {
  await openFlightDetailsTab(user, /Assignments & Bus Check/);
}