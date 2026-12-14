/**
 * Roster edits that touch more than one person. Callers run the writes, then
 * refresh the flight once instead of once per record.
 */

/**
 * Veteran bus and caller edits also write the paired guardian. A guardian edit
 * stays on that guardian.
 * @param {string} personId
 * @param {string} personType
 * @param {object} updates
 * @param {{ id?: string } | null | undefined} pairedGuardian
 * @returns {{ personId: string, personType: string, updates: object }[]}
 */
export function pairedRosterWrites(personId, personType, updates, pairedGuardian) {
  const writes = [{ personId, personType, updates }];
  if (personType === 'Veteran' && pairedGuardian?.id) {
    writes.push({ personId: pairedGuardian.id, personType: 'Guardian', updates });
  }
  return writes;
}

/**
 * @param {(personId: string, personType: string, updates: object, options: { refresh: boolean }) => Promise<void>} updatePerson
 * @param {{ personId: string, personType: string, updates: object }[]} writes
 * @param {{ refresh?: boolean }} [options] When refresh is false, every write skips the roster refetch.
 */
export async function runRosterWrites(updatePerson, writes, { refresh = true } = {}) {
  for (let index = 0; index < writes.length; index += 1) {
    const write = writes[index];
    const isLast = index === writes.length - 1;
    await updatePerson(write.personId, write.personType, write.updates, {
      refresh: refresh && isLast,
    });
  }
}

/**
 * Changed mobile-sheet fields, in desktop column order. A cascading veteran
 * field includes the guardian write in the same task. Read-only and unchanged
 * fields are omitted.
 * @param {object} form
 * @param {object} baseline
 * @param {string} veteranCallerValue
 */
export function collectRosterSheetTasks(form, baseline, veteranCallerValue) {
  const tasks = [];

  for (const section of form.sections) {
    for (const field of section.fields) {
      if (field.kind === 'readonly') {
        continue;
      }
      const next = form.values[field.key];
      if (next === baseline.values[field.key]) {
        continue;
      }
      const writes = [
        { personId: field.personId, personType: field.role, updates: field.toPayload(next) },
      ];
      if (field.cascadeToGuardian && form.guardianId) {
        writes.push({
          personId: form.guardianId,
          personType: 'Guardian',
          updates: field.toPayload(next),
        });
      }
      tasks.push({
        writes,
        errorMessage: `Failed to update ${field.label}`,
        rebase(nextBaseline) {
          nextBaseline.values = { ...nextBaseline.values, [field.key]: next };
        },
      });
    }
  }

  if (form.pendingCallerSync && form.guardianId) {
    tasks.push({
      writes: [
        {
          personId: form.guardianId,
          personType: 'Guardian',
          updates: { call: { assigned_to: veteranCallerValue } },
        },
      ],
      errorMessage: 'Failed to sync guardian caller',
      rebase(nextBaseline) {
        nextBaseline.pendingCallerSync = false;
        nextBaseline.guardianAssignedTo = veteranCallerValue;
      },
    });
  }

  return tasks;
}
