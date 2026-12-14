'use client';

import * as React from 'react';

import { applyDefaultSettings } from '@/lib/settings/apply-default-settings';

export const SettingsContext = React.createContext({
  settings: applyDefaultSettings({}),
  setSettings: () => {
    // noop
  },
});

export function SettingsProvider({ children, settings: initialSettings }) {
  const [state, setState] = React.useState(initialSettings);

  React.useEffect(() => {
    setState(initialSettings);
  }, [initialSettings]);

  const setSettings = React.useCallback((newSettings) => {
    setState(newSettings);
  }, []);

  const value = React.useMemo(
    () => ({
      settings: state,
      setSettings,
    }),
    [setSettings, state]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const SettingsConsumer = SettingsContext.Consumer;
