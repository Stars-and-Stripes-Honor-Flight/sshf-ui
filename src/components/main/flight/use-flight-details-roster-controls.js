import * as React from 'react';

import { loadSavedPreset } from '@/components/main/flight/column-configs';
import {
  ROSTER_GRID_CONTROLS,
  buildRosterControlsFromUrl,
  buildRosterFilterResetUrlUpdates,
} from '@/components/main/flight/roster-grid-controls';
import { useGridControls } from '@/hooks/use-grid-controls';

function initialDeferredActivityPreset(urlPreset) {
  if (typeof window === 'undefined') {
    return urlPreset;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('view')) {
    return urlPreset;
  }
  return loadSavedPreset();
}

export function useFlightDetailsRosterControls() {
  const { values: rosterUrlValues, setValues: setRosterUrlValues } = useGridControls({
    schema: ROSTER_GRID_CONTROLS,
    pathname: '/flights/details',
  });
  const rosterControls = React.useMemo(() => buildRosterControlsFromUrl(rosterUrlValues), [rosterUrlValues]);
  const urlActivityPreset = rosterControls.activityPreset;
  const [activityPreset, setLocalActivityPreset] = React.useState(() =>
    initialDeferredActivityPreset(urlActivityPreset)
  );
  const [deferredActivityPreset, setDeferredActivityPreset] = React.useState(() =>
    initialDeferredActivityPreset(urlActivityPreset)
  );
  const userViewSwitchRef = React.useRef(false);
  const urlViewHydratedRef = React.useRef(false);
  const nameFilterFromUrl = rosterControls.nameFilter;
  const [nameFilterDraft, setNameFilterDraft] = React.useState(null);
  const nameFilter = nameFilterDraft ?? nameFilterFromUrl;

  React.useEffect(() => {
    const urlHasView =
      typeof window !== 'undefined' && Boolean(new URLSearchParams(window.location.search).get('view'));
    if (!urlViewHydratedRef.current && !urlHasView) {
      urlViewHydratedRef.current = true;
      return;
    }
    urlViewHydratedRef.current = true;

    if (userViewSwitchRef.current) {
      userViewSwitchRef.current = false;
      setLocalActivityPreset(urlActivityPreset);
      React.startTransition(() => {
        setDeferredActivityPreset(urlActivityPreset);
      });
      return;
    }
    setLocalActivityPreset(urlActivityPreset);
    setDeferredActivityPreset(urlActivityPreset);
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
      if (view === activityPreset && view === urlActivityPreset) {
        return;
      }
      userViewSwitchRef.current = true;
      setNameFilterDraft(null);
      setRosterUrlValues({
        ...buildRosterFilterResetUrlUpdates(),
        view,
        sort: rosterUrlValues.sort,
      });
      setLocalActivityPreset(view);
      React.startTransition(() => {
        setDeferredActivityPreset(view);
      });
    },
    [activityPreset, rosterUrlValues.sort, setRosterUrlValues, urlActivityPreset]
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
    activityPreset,
    deferredActivityPreset,
    setActivityPreset,
    handleResetRosterFilters,
    handleResetSecondaryRosterFilters,
  };
}
