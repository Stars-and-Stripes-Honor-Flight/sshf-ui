/** @jest-environment node */

import * as settings from '@/contexts/settings';
import * as userContext from '@/contexts/auth/domain/user-context';

describe('dead context consumers', () => {
  test('does not export unused UserConsumer or SettingsConsumer helpers', () => {
    expect(userContext.UserConsumer).toBeUndefined();
    expect(settings.SettingsConsumer).toBeUndefined();
  });
});
