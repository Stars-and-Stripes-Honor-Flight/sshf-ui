/** @jest-environment node */

import { stickyHeaderBarSurfaceSx } from '../sticky-header-surface';

describe('stickyHeaderBarSurfaceSx', () => {
  test.each([false, true])(
    'uses an opaque paper background with the environment banner set to %s',
    (showEnvironmentBanner) => {
      const sx = stickyHeaderBarSurfaceSx(showEnvironmentBanner);

      expect(sx).toEqual({ backgroundColor: 'background.paper' });
    }
  );
});
