import * as React from 'react';
import { render } from '@testing-library/react';
import { axe } from 'jest-axe';
import '@testing-library/jest-dom';

import { UnsavedChangesDialog } from '../unsaved-changes-dialog';

describe('UnsavedChangesDialog accessibility', () => {
  test('has no detectable accessibility violations when open', async () => {
    const { container } = render(
      <UnsavedChangesDialog open onClose={() => {}} onDiscard={() => {}} entityType="veteran" />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});