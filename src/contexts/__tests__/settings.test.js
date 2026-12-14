import * as React from 'react';
import { render } from '@testing-library/react';

import { SettingsContext, SettingsProvider } from '@/contexts/settings';

const initialSettings = {
  primaryColor: 'honorFlightBlue',
  direction: 'ltr',
  language: 'en',
};

function Probe({ seen }) {
  seen.push(React.useContext(SettingsContext));
  return null;
}

describe('SettingsProvider', () => {
  test('keeps the same context value while settings do not change', () => {
    const seen = [];
    const { rerender } = render(
      <SettingsProvider settings={initialSettings}>
        <Probe seen={seen} />
      </SettingsProvider>
    );

    rerender(
      <SettingsProvider settings={initialSettings}>
        <Probe seen={seen} />
      </SettingsProvider>
    );

    expect(seen).toHaveLength(2);
    expect(seen[1]).toBe(seen[0]);
    expect(seen[1].settings).toBe(initialSettings);
    expect(seen[1].setSettings).toBe(seen[0].setSettings);
  });
});
