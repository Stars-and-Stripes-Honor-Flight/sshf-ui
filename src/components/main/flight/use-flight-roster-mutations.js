import * as React from 'react';

import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';
import { buildPersonUpdatePayload } from '@/components/main/flight/person-update';
import { patchGuardianInFlightPairs } from '@/components/main/flight/training-check-in-helpers';

/**
 * Roster writes. A default update refreshes details and assignments once.
 * Paired and batch callers pass `{ refresh: false }` and refresh themselves.
 * @param {{ refreshRoster: () => Promise<void>, setFlightData: Function }} options
 */
export function useFlightRosterMutations({ refreshRoster, setFlightData }) {
  const handleGuardianTrainingCheckIn = React.useCallback(
    async (guardianId, updates, detailPatch) => {
      try {
        const fullPerson = await api.getGuardian(guardianId);
        const payload = buildPersonUpdatePayload(fullPerson, updates, 'Guardian');
        await api.updateGuardian(guardianId, payload);
        setFlightData((previous) =>
          previous
            ? {
                ...previous,
                pairs: patchGuardianInFlightPairs(previous.pairs, guardianId, detailPatch),
              }
            : previous
        );
      } catch (error) {
        console.error('Failed to check in guardian:', error);
        toast.error('Failed to save check-in');
        throw error;
      }
    },
    [setFlightData]
  );

  const handleUpdatePerson = React.useCallback(
    async (personId, personType, updates, options = {}) => {
      try {
        if (updates.flight?.seat !== undefined) {
          if (personType === 'Veteran') {
            await api.updateVeteranSeat(personId, updates.flight.seat);
          } else if (personType === 'Guardian') {
            await api.updateGuardianSeat(personId, updates.flight.seat);
          }
        } else if (updates.apparel_shirt_size !== undefined) {
          if (personType === 'Veteran') {
            await api.updateVeteranApparelShirtSize(personId, updates.apparel_shirt_size);
          } else if (personType === 'Guardian') {
            await api.updateGuardianApparelShirtSize(personId, updates.apparel_shirt_size);
          }
        } else if (updates.apparel_jacket_size !== undefined) {
          if (personType === 'Veteran') {
            await api.updateVeteranApparelJacketSize(personId, updates.apparel_jacket_size);
          } else if (personType === 'Guardian') {
            await api.updateGuardianApparelJacketSize(personId, updates.apparel_jacket_size);
          }
        } else if (updates.apparel_notes !== undefined) {
          if (personType === 'Veteran') {
            await api.updateVeteranApparelNotes(personId, updates.apparel_notes);
          } else if (personType === 'Guardian') {
            await api.updateGuardianApparelNotes(personId, updates.apparel_notes);
          }
        } else if (updates.flight_waiver !== undefined) {
          if (personType === 'Guardian') {
            await api.updateGuardianWaiver(personId, updates.flight_waiver);
          }
        } else if (updates.flight_training_see_doc !== undefined) {
          if (personType === 'Guardian') {
            await api.updateGuardianTrainingSeeDoc(personId, updates.flight_training_see_doc);
          }
        } else if (updates.mail_call_received !== undefined) {
          if (personType === 'Veteran') {
            await api.updateVeteranMailCallReceived(personId, updates.mail_call_received);
          }
        } else if (updates.mail_call_adopt !== undefined) {
          if (personType === 'Veteran') {
            await api.updateVeteranMailCallAdopt(personId, updates.mail_call_adopt);
          }
        } else if (updates.mail_call_notes !== undefined) {
          if (personType === 'Veteran') {
            await api.updateVeteranMailCallNotes(personId, updates.mail_call_notes);
          }
        } else {
          let fullPerson;
          if (personType === 'Veteran') {
            fullPerson = await api.getVeteran(personId);
          } else if (personType === 'Guardian') {
            fullPerson = await api.getGuardian(personId);
          }

          const payload = buildPersonUpdatePayload(fullPerson, updates, personType);

          if (personType === 'Veteran') {
            await api.updateVeteran(personId, payload);
          } else if (personType === 'Guardian') {
            await api.updateGuardian(personId, payload);
          }
        }
        if (options.refresh !== false) {
          await refreshRoster();
        }
      } catch (error) {
        console.error('Failed to update person:', error);
        throw error;
      }
    },
    [refreshRoster]
  );

  const handlePairingComplete = React.useCallback(async () => {
    try {
      await refreshRoster();
    } catch (error) {
      console.error('Failed to refresh flight data:', error);
      toast.error('Failed to refresh flight data');
    }
  }, [refreshRoster]);

  return {
    handleUpdatePerson,
    handleGuardianTrainingCheckIn,
    handlePairingComplete,
  };
}
