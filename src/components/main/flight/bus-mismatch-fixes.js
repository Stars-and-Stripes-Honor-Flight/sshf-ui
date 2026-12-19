/**
 * Preview rows for the Assignments bus-mismatch fixer. A veteran with no bus
 * takes the guardian's bus; otherwise the guardian takes the veteran's bus.
 * @param {Array<{ pairId: string, busMismatch?: boolean, people?: object[] }>} pairs
 */
export function buildBusMismatchFixes(pairs = []) {
  return pairs
    .filter((pair) => pair.busMismatch)
    .map((pair) => {
      const veteran = pair.people?.find((person) => person.type === 'Veteran');
      const guardian = pair.people?.find((person) => person.type === 'Guardian');
      const newBus = veteran?.bus === 'None' ? guardian?.bus : veteran?.bus;

      return {
        pairId: pair.pairId,
        veteranId: veteran?.id,
        guardianId: guardian?.id,
        veteranName: veteran ? `${veteran.name_first} ${veteran.name_last}` : 'Unknown',
        guardianName: guardian ? `${guardian.name_first} ${guardian.name_last}` : 'Unknown',
        currentVeteranBus: veteran?.bus || 'N/A',
        currentGuardianBus: guardian?.bus || 'N/A',
        newBus: newBus || 'None',
      };
    });
}

/**
 * Writes needed to apply a previewed mismatch fix.
 * @param {ReturnType<typeof buildBusMismatchFixes>} fixes
 */
export function busMismatchWrites(fixes = []) {
  const writes = [];
  for (const fix of fixes) {
    if (fix.veteranId && fix.currentVeteranBus !== fix.newBus) {
      writes.push({
        personId: fix.veteranId,
        personType: 'Veteran',
        updates: { flight: { bus: fix.newBus } },
      });
    }
    if (fix.guardianId && fix.currentGuardianBus !== fix.newBus) {
      writes.push({
        personId: fix.guardianId,
        personType: 'Guardian',
        updates: { flight: { bus: fix.newBus } },
      });
    }
  }
  return writes;
}
