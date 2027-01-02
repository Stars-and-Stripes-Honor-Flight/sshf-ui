'use client';

import * as React from 'react';

import { WingmanConversationProvider } from '@/components/main/wingman/wingman-conversation';

const noop = () => {};

const defaultValue = {
  open: false,
  setOpen: noop,
  toggle: noop,
  close: noop,
  buttonRef: { current: null },
  panelId: 'wingman-assistant-panel',
  panelBusy: false,
  setPanelBusy: noop,
  navigateToHome: noop,
};

const WingmanContext = React.createContext(defaultValue);

export function useWingman() {
  return React.useContext(WingmanContext);
}

export function WingmanProvider({ children, navigateToHome = noop }) {
  const [open, setOpen] = React.useState(false);
  const [panelBusy, setPanelBusy] = React.useState(false);
  const buttonRef = React.useRef(null);
  const panelId = React.useId();
  const resolvedPanelId = `wingman-assistant-panel-${panelId.replace(/:/g, '')}`;

  const close = React.useCallback(() => {
    setOpen(false);
  }, []);

  const toggle = React.useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  const value = React.useMemo(
    () => ({
      open,
      setOpen,
      toggle,
      close,
      buttonRef,
      panelId: resolvedPanelId,
      panelBusy,
      setPanelBusy,
      navigateToHome,
    }),
    [open, close, toggle, resolvedPanelId, panelBusy, navigateToHome]
  );

  return (
    <WingmanContext.Provider value={value}>
      <WingmanConversationProvider>{children}</WingmanConversationProvider>
    </WingmanContext.Provider>
  );
}