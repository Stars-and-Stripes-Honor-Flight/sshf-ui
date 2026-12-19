import * as React from 'react';

import {
  ROSTER_GRID_CONTROLS,
  buildRosterControlsFromUrl,
  buildRosterFilterResetUrlUpdates,
} from '@/components/main/flight/roster-grid-controls';
import { useGridControls } from '@/hooks/use-grid-controls';

export function useFlightDetailsRosterControls() {
  const { values: rosterUrlValues, setValues: setRosterUrlValues } = useGridControls({
    schema: ROSTER_GRID_CONTROLS,
    pathname: '/flights/details',
  });
  const rosterControls = React.useMemo(() => buildRosterControlsFromUrl(rosterUrlValues), [rosterUrlValues]);
  const urlActivityPreset = rosterControls.activityPreset;
  const [activityPreset, setLocalActivityPreset] = React.useState(urlActivityPreset);
  const nameFilterFromUrl = rosterControls.nameFilter;
  const [nameFilterDraft, setNameFilterDraft] = React.useState(null);
  const nameFilter = nameFilterDraft ?? nameFilterFromUrl;

  React.useEffect(() => {
    React.startTransition(() => {
      setLocalActivityPreset(urlActivityPreset);
    });
  }, [urlActivityPreset]);

  React.useEffect(() => {
    setNameFilterDraft((draft) => (draft === nameFilterFromUrl ? null : draft));
  }, [nameFilterFromUrl]);

  const {
    statusFilter,
    busFilter,
    crewFilter,
    planeFilter,
    assignedCallerFilter,
    noGuardianOnly,
    trainingTypeFilter,
    trainingGuardiansFocus,
    missingMailOnly,
    mailCallVeteransFocus,
    issueTypeFilter,
    sortBy,
  } = rosterControls;

  const setNameFilter = React.useCallback(
    (name) => {
      setRosterUrlValues({ name });
      if (name === '') {
        setNameFilterDraft(null);
      }
    },
    [setRosterUrlValues]
  );
  const setNameFilterInput = React.useCallback((name) => {
    setNameFilterDraft(name);
  }, []);
  const setStatusFilter = React.useCallback((status) => setRosterUrlValues({ status }), [setRosterUrlValues]);
  const setBusFilter = React.useCallback((bus) => setRosterUrlValues({ bus }), [setRosterUrlValues]);
  const setCrewFilter = React.useCallback((crew) => setRosterUrlValues({ crew }), [setRosterUrlValues]);
  const setPlaneFilter = React.useCallback((plane) => setRosterUrlValues({ plane }), [setRosterUrlValues]);
  const setAssignedCallerFilter = React.useCallback(
    (caller) => setRosterUrlValues({ caller }),
    [setRosterUrlValues]
  );
  const setNoGuardianOnly = React.useCallback(
    (noGuardian) => setRosterUrlValues({ noGuardian }),
    [setRosterUrlValues]
  );
  const setTrainingTypeFilter = React.useCallback(
    (trainingTypes) => setRosterUrlValues({ trainingTypes }),
    [setRosterUrlValues]
  );
  const setTrainingGuardiansFocus = React.useCallback(
    (trainingFocus) => setRosterUrlValues({ trainingFocus }),
    [setRosterUrlValues]
  );
  const setMissingMailOnly = React.useCallback(
    (missingMail) => setRosterUrlValues({ missingMail }),
    [setRosterUrlValues]
  );
  const setMailCallVeteransFocus = React.useCallback(
    (mailFocus) => setRosterUrlValues({ mailFocus }),
    [setRosterUrlValues]
  );
  const setIssueTypeFilter = React.useCallback(
    (issue) => setRosterUrlValues({ issue: issue === 'all' ? '' : issue }),
    [setRosterUrlValues]
  );
  const setSortBy = React.useCallback((sort) => setRosterUrlValues({ sort }), [setRosterUrlValues]);
  const setActivityPreset = React.useCallback(
    (view) => {
      setRosterUrlValues({ view });
      React.startTransition(() => {
        setLocalActivityPreset(view);
      });
    },
    [setRosterUrlValues]
  );

  const handleResetRosterFilters = React.useCallback(() => {
    setNameFilterDraft(null);
    setRosterUrlValues({
      ...buildRosterFilterResetUrlUpdates(),
      view: rosterUrlValues.view,
      sort: rosterUrlValues.sort,
    });
  }, [rosterUrlValues.sort, rosterUrlValues.view, setRosterUrlValues]);

  const handleResetSecondaryRosterFilters = React.useCallback(() => {
    setRosterUrlValues({
      crew: 'all',
      plane: 'all',
      caller: 'all',
      status: statusFilter === 'issues' ? 'issues' : 'all',
    });
  }, [setRosterUrlValues, statusFilter]);

  return {
    rosterUrlValues,
    setRosterUrlValues,
    rosterControls,
    nameFilter,
    setNameFilter,
    setNameFilterInput,
    statusFilter,
    setStatusFilter,
    busFilter,
    setBusFilter,
    crewFilter,
    setCrewFilter,
    planeFilter,
    setPlaneFilter,
    assignedCallerFilter,
    setAssignedCallerFilter,
    noGuardianOnly,
    setNoGuardianOnly,
    trainingTypeFilter,
    setTrainingTypeFilter,
    trainingGuardiansFocus,
    setTrainingGuardiansFocus,
    missingMailOnly,
    setMissingMailOnly,
    mailCallVeteransFocus,
    setMailCallVeteransFocus,
    issueTypeFilter,
    setIssueTypeFilter,
    sortBy,
    setSortBy,
    activityPreset: urlActivityPreset,
    deferredActivityPreset: activityPreset,
    setActivityPreset,
    handleResetRosterFilters,
    handleResetSecondaryRosterFilters,
  };
}
