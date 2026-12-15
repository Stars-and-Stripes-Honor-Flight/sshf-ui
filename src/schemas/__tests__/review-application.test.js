/** @jest-environment node */

import { applicationToFormDefaults } from '@/schemas/review-application';

describe('applicationToFormDefaults', () => {
  test('leaves blank gender, shirt size, and war era blank', () => {
    const defaults = applicationToFormDefaults({
      _id: 'review-app-blank',
      _rev: '1-blank',
      type: 'VeteranApp',
      name: { first: 'Casey', last: 'Quinn' },
    });

    expect(defaults.gender).toBe('');
    expect(defaults.shirt.size).toBe('');
    expect(defaults.vet_type).toBe('');
  });
});
