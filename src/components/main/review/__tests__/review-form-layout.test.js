import { render } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ReviewApplicationEditForm } from '@/components/main/review/review-application-edit-form';
import { expectDesktopSpan, expectStackedFullWidth, field, inputRoot } from '@/components/main/shared/__tests__/grid-size';

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href }) => <a href={href}>{children}</a>,
}));

jest.mock('@/lib/api', () => ({
  api: {
    updateReviewApplication: jest.fn(),
    updateReviewApplicationStatus: jest.fn(),
    acceptReviewApplication: jest.fn(),
    getReviewApplicationPossibleMatches: jest.fn(),
  },
}));

jest.mock('@/components/core/toaster', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({ can: () => true, hasAccess: true, permissions: [] }),
}));

const application = {
  _id: 'review-app-sample',
  _rev: '1-sample',
  type: 'VeteranApp',
  app_status: 'New',
  app_status_note: '',
  date_time: '2026-03-01T12:00:00Z',
  app_date: '2026-03-01',
  name: { first: 'Riley', middle: '', last: 'Sample', nickname: '' },
  address: {
    street: '10 Fictional Ave',
    city: 'Madison',
    county: 'Dane',
    state: 'WI',
    zip: '53703',
    phone_day: '608-555-0100',
    phone_mbl: '',
    email: 'riley.sample@example.com',
  },
  birth_date: '1946-06-06',
  gender: 'F',
  shirt: { size: 'M' },
  emerg_contact: { name: 'Avery Sample', address: { phone: '608-555-0199', email: '' } },
  vet_type: 'Korea',
  service: { branch: 'Navy', dates: '1951-1954', rank: 'PO3' },
  guardian: { pref_notes: '', pref_phone: '', pref_email: '' },
  medical: { usesWheelchair: false, requiresOxygen: false },
};

describe('Application review form layout (#338)', () => {
  test('uses flat cards, small inputs, and Grid2 spans that stack on a phone', () => {
    const { container } = render(<ReviewApplicationEditForm application={application} />);

    const cards = container.querySelectorAll('.MuiCard-root');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card).toHaveClass('MuiPaper-outlined');
      expect(card.className).not.toMatch(/MuiPaper-elevation/);
    }

    const first = field(container, 'name.first');
    const state = field(container, 'address.state');
    expect(inputRoot(first)).not.toHaveClass('MuiInputBase-sizeSmall');
    expectStackedFullWidth(first);
    expectDesktopSpan(first, { min: 4, max: 6 });
    expectStackedFullWidth(state);
    expectDesktopSpan(state, { min: 2, max: 3 });
  });
});
