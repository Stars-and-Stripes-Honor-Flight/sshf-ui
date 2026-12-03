import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ReviewApplicationEditForm } from '@/components/main/review/review-application-edit-form';
import { api } from '@/lib/api';

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href, target }) => (
    <a href={href} target={target}>
      {children}
    </a>
  ),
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
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const mockCan = jest.fn(() => true);

jest.mock('@/hooks/use-permissions', () => ({
  usePermissions: () => ({
    can: (permission) => mockCan(permission),
    hasAccess: true,
    permissions: [],
  }),
}));

const baseApplication = {
  _id: 'review-app-1',
  _rev: '1-abc',
  type: 'VeteranApp',
  app_status: 'New',
  app_status_note: '',
  date_time: '2024-01-01T12:00:00Z',
  app_date: '2024-01-01',
  name: {
    first: 'John',
    middle: '',
    last: 'Public',
    nickname: '',
  },
  address: {
    street: '1 Main St',
    city: 'Madison',
    county: 'Dane',
    state: 'WI',
    zip: '53703',
    phone_day: '555-0100',
    phone_mbl: '',
    email: 'john@example.com',
  },
  birth_date: '1940-01-01',
  gender: 'M',
  shirt: { size: 'L' },
  emerg_contact: {
    name: 'Jane Public',
    address: { phone: '555-0101', email: '' },
  },
  vet_type: 'WWII',
  service: { branch: 'Army', dates: '1942-1945', rank: 'PFC' },
  guardian: { pref_notes: '', pref_phone: '', pref_email: '' },
  medical: { usesWheelchair: false, requiresOxygen: false },
};

const statusActions = [
  {
    buttonName: /^reject$/i,
    confirmName: /confirm reject/i,
    status: 'Rejected',
    application: baseApplication,
  },
  {
    buttonName: /^trash$/i,
    confirmName: /confirm trash/i,
    status: 'Trash',
    application: baseApplication,
  },
  {
    buttonName: /^hold$/i,
    confirmName: /confirm hold/i,
    status: 'Hold',
    application: baseApplication,
  },
  {
    buttonName: /mark new/i,
    confirmName: /confirm mark new/i,
    status: 'New',
    application: { ...baseApplication, app_status: 'Hold' },
  },
];

function applicationNamed(application, first, id) {
  return {
    ...application,
    _id: id,
    name: { ...application.name, first },
  };
}

function expectNoReviewMutation() {
  expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
  expect(api.acceptReviewApplication).not.toHaveBeenCalled();
  expect(api.updateReviewApplication).not.toHaveBeenCalled();
}

describe('review actions require a second confirmation of the same application', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    api.getReviewApplicationPossibleMatches.mockResolvedValue({ threshold: 50, matches: [] });
    api.updateReviewApplicationStatus.mockImplementation(async (id, body) => ({
      ...baseApplication,
      _id: id,
      app_status: body.app_status,
      app_status_note: body.app_status_note,
    }));
    api.acceptReviewApplication.mockImplementation(async (id) => ({
      application: { ...baseApplication, _id: id, app_status: 'Accepted' },
      record: { _id: 'logistics-1' },
    }));
    api.updateReviewApplication.mockImplementation(async (id, data) => ({
      ...baseApplication,
      ...data,
      _id: id,
    }));
  });

  test.each(statusActions)(
    '$status is not sent on the first click and is sent only after confirming that application',
    async ({ buttonName, confirmName, status, application }) => {
      const user = userEvent.setup();
      render(<ReviewApplicationEditForm application={application} />);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: buttonName }));

      expectNoReviewMutation();

      const dialog = await screen.findByRole('dialog');
      expect(dialog).toHaveTextContent(application._id);
      expect(dialog).toHaveTextContent(`${application.name.first} ${application.name.last}`);
      expect(dialog).toHaveTextContent(status);
      expect(within(dialog).queryByRole('button', { name: buttonName })).not.toBeInTheDocument();

      await user.click(within(dialog).getByRole('button', { name: /^cancel$/i }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expectNoReviewMutation();

      await user.click(screen.getByRole('button', { name: buttonName }));
      const confirmDialog = await screen.findByRole('dialog');
      await user.click(within(confirmDialog).getByRole('button', { name: confirmName }));

      await waitFor(() => {
        expect(api.updateReviewApplicationStatus).toHaveBeenCalledTimes(1);
      });
      expect(api.updateReviewApplicationStatus).toHaveBeenCalledWith(application._id, {
        app_status: status,
        app_status_note: '',
      });
      expect(api.acceptReviewApplication).not.toHaveBeenCalled();
    }
  );

  test('Reject sends the status note the reviewer confirmed, for that application id', async () => {
    const user = userEvent.setup();
    const { container } = render(<ReviewApplicationEditForm application={baseApplication} />);

    const note = container.querySelector('textarea[name="app_status_note"]');
    expect(note).not.toBeNull();
    await user.type(note, 'Duplicate submission');
    await user.click(screen.getByRole('button', { name: /^reject$/i }));
    expectNoReviewMutation();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('review-app-1');
    expect(dialog).toHaveTextContent('Duplicate submission');
    await user.click(within(dialog).getByRole('button', { name: /confirm reject/i }));

    await waitFor(() => {
      expect(api.updateReviewApplicationStatus).toHaveBeenCalledWith('review-app-1', {
        app_status: 'Rejected',
        app_status_note: 'Duplicate submission',
      });
    });
  });

  test('Accept into logistics is not sent on the first click', async () => {
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /accept into logistics/i }));

    expectNoReviewMutation();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('review-app-1');
    expect(dialog).toHaveTextContent('John Public');
    expect(within(dialog).queryByRole('button', { name: /accept into logistics/i })).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^cancel$/i }));
    expectNoReviewMutation();

    await user.click(screen.getByRole('button', { name: /accept into logistics/i }));
    const confirmDialog = await screen.findByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: /confirm accept/i }));

    await waitFor(() => {
      expect(api.acceptReviewApplication).toHaveBeenCalledTimes(1);
    });
    expect(api.acceptReviewApplication).toHaveBeenCalledWith('review-app-1', {
      app_status_note: '',
    });
    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
  });

  test('a dirty form is not saved until Accept is confirmed for that application', async () => {
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);

    const firstName = screen.getByDisplayValue('John');
    await user.clear(firstName);
    await user.type(firstName, 'Jonathan');

    await user.click(screen.getByRole('button', { name: /accept into logistics/i }));
    expectNoReviewMutation();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('review-app-1');
    await user.click(within(dialog).getByRole('button', { name: /confirm accept/i }));

    await waitFor(() => {
      expect(api.acceptReviewApplication).toHaveBeenCalledWith('review-app-1', expect.any(Object));
    });
    const saveCalls = api.updateReviewApplication.mock.calls;
    expect(saveCalls.every(([id]) => id === 'review-app-1')).toBe(true);
  });

  test('Accept confirmation for a guardian application uses that guardian application id', async () => {
    const guardianApplication = {
      ...baseApplication,
      _id: 'guardian-app-9',
      type: 'GuardianApp',
      name: { ...baseApplication.name, first: 'Mary', last: 'Guardian' },
      veteran: { pref_notes: '' },
    };
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={guardianApplication} />);

    await user.click(screen.getByRole('button', { name: /accept into logistics/i }));
    expectNoReviewMutation();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('guardian-app-9');
    expect(dialog).toHaveTextContent('Mary Guardian');
    await user.click(within(dialog).getByRole('button', { name: /confirm accept/i }));

    await waitFor(() => {
      expect(api.acceptReviewApplication).toHaveBeenCalledWith('guardian-app-9', {
        app_status_note: '',
      });
    });
    expect(api.acceptReviewApplication).not.toHaveBeenCalledWith('review-app-1', expect.anything());
  });

  test('confirming Reject after the form is given a different application does not update the new id', async () => {
    const first = applicationNamed(baseApplication, 'Ada', 'review-app-a');
    const second = applicationNamed(baseApplication, 'Grace', 'review-app-b');
    const user = userEvent.setup();
    const { rerender } = render(<ReviewApplicationEditForm application={first} />);

    await user.click(screen.getByRole('button', { name: /^reject$/i }));
    expectNoReviewMutation();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('review-app-a');
    expect(dialog).toHaveTextContent('Ada Public');

    rerender(<ReviewApplicationEditForm application={second} />);

    const stillOpen = screen.queryByRole('dialog');
    if (stillOpen) {
      const confirm = within(stillOpen).queryByRole('button', { name: /confirm reject/i });
      if (confirm) {
        await user.click(confirm);
      }
    }

    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalledWith('review-app-b', expect.anything());
    expect(api.acceptReviewApplication).not.toHaveBeenCalled();
    expect(api.updateReviewApplication).not.toHaveBeenCalledWith('review-app-b', expect.anything());
    for (const [id, body] of api.updateReviewApplicationStatus.mock.calls) {
      expect(id).toBe('review-app-a');
      expect(body.app_status).toBe('Rejected');
    }
  });
});
