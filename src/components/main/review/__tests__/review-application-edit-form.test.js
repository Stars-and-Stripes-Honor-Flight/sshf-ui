import fs from 'node:fs';
import path from 'node:path';

import { render, screen, waitFor, waitForElementToBeRemoved, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import { ReviewApplicationEditForm } from '@/components/main/review/review-application-edit-form';
import { api } from '@/lib/api';
import { toast } from '@/components/core/toaster';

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

describe('ReviewApplicationEditForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    api.getReviewApplicationPossibleMatches.mockResolvedValue({ threshold: 50, matches: [] });
  });

  test('offers Cold War and Gulf War after Vietnam in the war era dropdown', async () => {
    const { container } = render(<ReviewApplicationEditForm application={baseApplication} />);
    const hiddenInput = container.querySelector('[name="vet_type"]');
    const selectDisplay = hiddenInput.closest('.MuiFormControl-root').querySelector('.MuiSelect-select');
    fireEvent.mouseDown(selectDisplay);

    const listbox = await screen.findByRole('listbox');
    const options = within(listbox).getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual([
      'Not provided',
      'WWII',
      'Korea',
      'Vietnam',
      'Cold War',
      'Gulf War',
      'Afghanistan',
      'Iraq',
      'Other',
    ]);
  });

  test('re-enables actions when pre-save fails during Accept on a dirty form', async () => {
    const saveError = Object.assign(new Error('Network error'), { status: 500 });
    api.updateReviewApplication.mockRejectedValue(saveError);

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);

    const firstName = screen.getByDisplayValue('John');
    await user.clear(firstName);
    await user.type(firstName, 'Jonathan');

    await confirmNamedAction(user, /accept into logistics/i);

    await waitFor(() => {
      expect(api.updateReviewApplication).toHaveBeenCalled();
    });

    expect(api.acceptReviewApplication).not.toHaveBeenCalled();
    expect(screen.getByText('Network error')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save corrections/i })).toBeEnabled();
      expect(screen.getByRole('button', { name: /accept into logistics/i })).toBeEnabled();
      expect(screen.getByRole('button', { name: /^hold$/i })).toBeEnabled();
    });
  });

  test('saves dirty fields then accepts when pre-save succeeds', async () => {
    const updatedApp = { ...baseApplication, _rev: '2-def', name: { ...baseApplication.name, first: 'Jonathan' } };
    api.updateReviewApplication.mockResolvedValue(updatedApp);
    api.acceptReviewApplication.mockResolvedValue({
      application: { ...updatedApp, app_status: 'Accepted' },
      record: { _id: 'vet-1' },
    });

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);

    const firstName = screen.getByDisplayValue('John');
    await user.clear(firstName);
    await user.type(firstName, 'Jonathan');

    await confirmNamedAction(user, /accept into logistics/i);

    await waitFor(() => {
      expect(api.updateReviewApplication).toHaveBeenCalled();
      expect(api.acceptReviewApplication).toHaveBeenCalledWith('review-app-1', {
        app_status_note: '',
      });
    });

    expect(toast.success).toHaveBeenCalledWith('Application accepted into logistics');
  });

  test('shows calculated age in the birth date label for a valid ISO date', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 23));

    const { container } = render(<ReviewApplicationEditForm application={baseApplication} />);
    const birthLabel = container
      .querySelector('input[name="birth_date"]')
      .closest('.MuiFormControl-root')
      .querySelector('label');

    expect(birthLabel).toHaveTextContent('Birth date (YYYY-MM-DD) (Age: 86)');

    jest.useRealTimers();
  });

  test('omits age from the birth date label when the value is not a valid YYYY-MM-DD date', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 23));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const { container } = render(
      <ReviewApplicationEditForm application={{ ...baseApplication, birth_date: '' }} />
    );

    const birthInput = container.querySelector('input[name="birth_date"]');
    await user.type(birthInput, '1940-13');

    const birthLabel = birthInput.closest('.MuiFormControl-root').querySelector('label');
    expect(birthLabel).toHaveTextContent('Birth date (YYYY-MM-DD)');
    expect(birthLabel.textContent).not.toMatch(/\(Age:/);

    jest.useRealTimers();
  });

  test('shows possible duplicates in the header and still accepts after dismiss', async () => {
    api.getReviewApplicationPossibleMatches.mockResolvedValue({
      threshold: 50,
      matches: [
        {
          source: 'main',
          id: 'vet-9',
          type: 'Veteran',
          name: 'Ada Lovelace',
          score: 87,
          reasons: ['Same last name'],
          crossType: false,
        },
      ],
    });
    api.acceptReviewApplication.mockResolvedValue({
      application: { ...baseApplication, app_status: 'Accepted' },
    });

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);

    const heading = screen.getByRole('heading', { name: 'Veteran application' });
    const header = heading.closest('.MuiCardContent-root');
    const alert = await within(header).findByRole('alert', { name: /possible duplicates found/i });
    expect(alert).not.toHaveAttribute('aria-label');
    expect(alert.className).toMatch(/MuiAlert-standardWarning/);
    expect(within(alert).getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute(
      'href',
      '/veterans/details?id=vet-9'
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(within(alert).getByRole('button', { name: /close/i }));

    expect(within(header).queryByText(/possible duplicates found/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const acceptButton = screen.getByRole('button', { name: /accept into logistics/i });
    expect(acceptButton).toBeEnabled();
    await confirmNamedAction(user, /accept into logistics/i);

    await waitFor(() => {
      expect(api.acceptReviewApplication).toHaveBeenCalledWith('review-app-1', {
        app_status_note: '',
      });
    });
  });

  test('hides accept and disables review actions without those permissions', () => {
    mockCan.mockImplementation(() => false);

    render(<ReviewApplicationEditForm application={baseApplication} />);

    expect(screen.queryByRole('button', { name: /accept into logistics/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save corrections/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^hold$/i })).toBeDisabled();
  });
});

function applicationMissingOptionalFields() {
  return {
    ...baseApplication,
    _id: 'review-app-blank',
    name: { first: 'Casey', middle: '', last: 'Quinn', nickname: '' },
    address: { ...baseApplication.address, email: 'casey.quinn@example.com' },
    gender: '',
    shirt: { size: '' },
    vet_type: '',
  };
}

function field(name) {
  const input = document.querySelector(`[name="${name}"]`);
  if (!input) {
    throw new Error(`Missing field ${name}`);
  }
  return input;
}

function alertWithText(pattern) {
  const alert = screen.getAllByRole('alert').find((node) => pattern.test(node.textContent || ''));
  if (!alert) {
    throw new Error(`Missing alert ${pattern}`);
  }
  return alert;
}

async function confirmNamedAction(user, name) {
  await user.click(screen.getByRole('button', { name }));
  const dialog = await screen.findByRole('dialog', { name });
  await user.click(within(dialog).getByRole('button', { name }));
}

function dirtyFirstName(_user, next = 'Jonathan') {
  const firstName = field('name.first');
  fireEvent.change(firstName, { target: { value: next } });
  return firstName;
}

describe('Review application data safety (issue #345)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
    api.getReviewApplicationPossibleMatches.mockResolvedValue({ threshold: 50, matches: [] });
    api.updateReviewApplication.mockImplementation(async (_id, payload) => ({
      ...baseApplication,
      ...payload,
      _rev: '2-save',
    }));
    api.updateReviewApplicationStatus.mockImplementation(async (_id, body) => ({
      ...baseApplication,
      ...body,
      _rev: '2-status',
    }));
    api.acceptReviewApplication.mockResolvedValue({
      application: { ...baseApplication, app_status: 'Accepted', _rev: '3-accept' },
    });
  });

  test('asks to save, discard, or cancel before a status change drops unsaved corrections', async () => {
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={{ ...baseApplication, app_status: 'Hold' }} />);
    await dirtyFirstName(user);

    const markNew = screen.getByRole('button', { name: /mark new/i });
    await user.click(markNew);

    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
    expect(api.updateReviewApplication).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog', { name: /unsaved corrections/i });
    expect(within(dialog).getByRole('button', { name: /save corrections & set status/i })).toBeEnabled();
    expect(within(dialog).getByRole('button', { name: /discard corrections/i })).toBeEnabled();
    expect(within(dialog).getByRole('button', { name: /^cancel$/i })).toBeEnabled();

    await user.click(within(dialog).getByRole('button', { name: /^cancel$/i }));
    await waitForElementToBeRemoved(dialog);
    expect(field('name.first')).toHaveValue('Jonathan');
    expect(document.activeElement).toBe(markNew);
    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
  });

  test.each(['Hold'])(
    'keeps unsaved corrections off the %s request until the reviewer chooses',
    async (status) => {
      const user = userEvent.setup();
      render(<ReviewApplicationEditForm application={baseApplication} />);
      await dirtyFirstName(user);

      await user.click(screen.getByRole('button', { name: new RegExp(`^${status}$`, 'i') }));

      expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
      const dialog = await screen.findByRole('dialog', { name: /unsaved corrections/i });

      await user.click(within(dialog).getByRole('button', { name: /discard corrections/i }));

      await waitFor(() => {
        expect(api.updateReviewApplicationStatus).toHaveBeenCalledWith('review-app-1', {
          app_status: status,
          app_status_note: '',
        });
      });
      expect(api.updateReviewApplication).not.toHaveBeenCalled();
    }
  );

  test('confirms trash after the unsaved-corrections choice when the form is dirty', async () => {
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);
    await dirtyFirstName(user);

    await user.click(screen.getByRole('button', { name: /^trash$/i }));
    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();

    const unsaved = await screen.findByRole('dialog', { name: /unsaved corrections/i });
    await user.click(within(unsaved).getByRole('button', { name: /discard corrections/i }));

    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog', { name: /trash/i });
    expect(dialog).toHaveTextContent(/hides the application from the queue/i);
    await user.click(within(dialog).getByRole('button', { name: /trash/i }));

    await waitFor(() => {
      expect(api.updateReviewApplicationStatus).toHaveBeenCalledWith('review-app-1', {
        app_status: 'Trash',
        app_status_note: '',
      });
    });
    expect(api.updateReviewApplication).not.toHaveBeenCalled();
  });

  test('confirms reject after the unsaved-corrections choice when the form is dirty', async () => {
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);
    await dirtyFirstName(user);
    fireEvent.change(field('app_status_note'), { target: { value: 'Outside the service area' } });

    await user.click(screen.getByRole('button', { name: /^reject$/i }));
    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();

    const unsaved = await screen.findByRole('dialog', { name: /unsaved corrections/i });
    await user.click(within(unsaved).getByRole('button', { name: /save corrections & set status/i }));

    await waitFor(() => {
      expect(api.updateReviewApplication).toHaveBeenCalled();
    });
    expect(api.updateReviewApplication.mock.calls[0][1].name.first).toBe('Jonathan');
    expect(api.updateReviewApplication.mock.calls[0][1].app_status_note).toBe('Outside the service area');
    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog', { name: /reject/i });
    expect(dialog).toHaveTextContent('Jonathan Public');
    expect(dialog).toHaveTextContent(/veteran/i);
    expect(dialog).toHaveTextContent(/outside the service area/i);
    await user.click(within(dialog).getByRole('button', { name: /reject/i }));

    await waitFor(() => {
      expect(api.updateReviewApplicationStatus).toHaveBeenCalledWith('review-app-1', {
        app_status: 'Rejected',
        app_status_note: 'Outside the service area',
      });
    });
  }, 15_000);

  test('saves corrections through validation before setting status', async () => {
    api.updateReviewApplication.mockResolvedValue({
      ...baseApplication,
      _rev: '2-def',
      name: { ...baseApplication.name, first: 'Jonathan' },
    });
    api.updateReviewApplicationStatus.mockResolvedValue({
      ...baseApplication,
      _rev: '3-ghi',
      app_status: 'Hold',
      name: { ...baseApplication.name, first: 'Jonathan' },
    });

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);
    await dirtyFirstName(user);
    await user.click(screen.getByRole('button', { name: /^hold$/i }));

    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog', { name: /unsaved corrections/i });
    await user.click(within(dialog).getByRole('button', { name: /save corrections & set status/i }));

    await waitFor(() => {
      expect(api.updateReviewApplication).toHaveBeenCalled();
    });
    const payload = api.updateReviewApplication.mock.calls[0][1];
    expect(payload.name.first).toBe('Jonathan');
    await waitFor(() => {
      expect(api.updateReviewApplicationStatus).toHaveBeenCalledWith('review-app-1', {
        app_status: 'Hold',
        app_status_note: '',
      });
    });
  });

  test('does not set status when saving corrections fails validation', async () => {
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);
    const firstName = field('name.first');
    await user.clear(firstName);
    await user.click(screen.getByRole('button', { name: /^hold$/i }));

    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog', { name: /unsaved corrections/i });
    await user.click(within(dialog).getByRole('button', { name: /save corrections & set status/i }));

    expect(await screen.findByText(/first name is required/i)).toBeInTheDocument();
    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();
    expect(api.updateReviewApplication).not.toHaveBeenCalled();
  });

  test('rejects an accept that fails reviewApplicationFormSchema and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);

    const firstName = field('name.first');
    const email = field('address.email');
    await user.clear(firstName);
    await user.clear(email);
    await user.type(email, 'not-an-email');

    await user.click(screen.getByRole('button', { name: /accept into logistics/i }));

    expect(api.updateReviewApplication).not.toHaveBeenCalled();
    expect(api.acceptReviewApplication).not.toHaveBeenCalled();

    const summary = alertWithText(/first name is required/i);
    expect(summary).toHaveTextContent(/invalid email/i);
    expect(document.activeElement).toBe(firstName);
  });

  test('shows accept failures as an error alert with retry', async () => {
    const saveError = Object.assign(new Error('Network error'), { status: 500 });
    api.acceptReviewApplication.mockRejectedValue(saveError);

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);
    await confirmNamedAction(user, /accept into logistics/i);

    const alert = await waitFor(() => alertWithText(/network error/i));
    expect(alert.className).toMatch(/MuiAlert-(standard|filled|outlined)?Error|MuiAlert-colorError/);
    expect(alert.className).not.toMatch(/MuiAlert-colorSuccess|MuiAlert-standardSuccess/);

    await user.click(within(alert).getByRole('button', { name: /retry/i }));
    await waitFor(() => {
      expect(api.acceptReviewApplication).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByRole('dialog', { name: /accept into logistics/i })).not.toBeInTheDocument();
  });

  test('shows an accept conflict as a warning', async () => {
    api.acceptReviewApplication.mockRejectedValue(
      Object.assign(
        new Error('Could not save to waitlist. The logistics record was already modified since the last accept.'),
        { status: 409 }
      )
    );

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);
    await confirmNamedAction(user, /accept into logistics/i);

    const alert = await waitFor(() => alertWithText(/already modified/i));
    expect(alert.className).toMatch(/MuiAlert-colorWarning|MuiAlert-standardWarning/);
    expect(alert.className).not.toMatch(/MuiAlert-colorError|MuiAlert-standardError/);
  });

  test('shows a failed save as an error alert', async () => {
    api.updateReviewApplication.mockRejectedValue(Object.assign(new Error('Network error'), { status: 500 }));

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);
    await dirtyFirstName(user);
    await user.click(screen.getByRole('button', { name: /save corrections/i })).catch(() => {});

    const alert = await waitFor(() => alertWithText(/network error/i));
    expect(alert.className).toMatch(/MuiAlert-(standard|filled|outlined)?Error|MuiAlert-colorError/);
    expect(alert.className).not.toMatch(/MuiAlert-colorSuccess|MuiAlert-standardSuccess/);
  });

  test('shows missing gender, shirt size, and war era as Not provided and does not save invented values', async () => {
    api.updateReviewApplication.mockImplementation(async (_id, payload) => ({
      ...applicationMissingOptionalFields(),
      ...payload,
      _rev: '2-saved',
    }));

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={applicationMissingOptionalFields()} />);

    const gender = screen.getByRole('combobox', { name: /gender/i });
    const shirt = screen.getByRole('combobox', { name: /shirt size/i });
    const warEra = screen.getByRole('combobox', { name: /war era/i });
    expect(gender).toHaveTextContent(/not provided/i);
    expect(shirt).toHaveTextContent(/not provided/i);
    expect(warEra).toHaveTextContent(/not provided/i);
    expect(gender).toHaveAccessibleDescription(/needs follow-up/i);
    expect(shirt).toHaveAccessibleDescription(/needs follow-up/i);
    expect(warEra).toHaveAccessibleDescription(/needs follow-up/i);

    await dirtyFirstName(user, 'Cady');
    await user.click(screen.getByRole('button', { name: /save corrections/i }));

    await waitFor(() => {
      expect(api.updateReviewApplication).toHaveBeenCalled();
    });
    const payload = api.updateReviewApplication.mock.calls[0][1];
    expect(payload.gender).not.toBe('M');
    expect(payload.shirt?.size).not.toBe('None');
    expect(payload.vet_type).not.toBe('WWII');
    expect(['', undefined]).toContain(payload.gender);
    expect(['', undefined]).toContain(payload.shirt?.size);
    expect(['', undefined]).toContain(payload.vet_type);
    expect(payload.name.first).toBe('Cady');
  });

  test('saves gender, shirt size, and war era when the reviewer picks them', async () => {
    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={applicationMissingOptionalFields()} />);

    await user.click(screen.getByRole('combobox', { name: /gender/i }));
    await user.click(await screen.findByRole('option', { name: 'Male' }));
    await user.click(screen.getByRole('combobox', { name: /shirt size/i }));
    await user.click(await screen.findByRole('option', { name: 'L' }));
    await user.click(screen.getByRole('combobox', { name: /war era/i }));
    await user.click(await screen.findByRole('option', { name: 'Korea' }));

    await user.click(screen.getByRole('button', { name: /save corrections/i }));

    await waitFor(() => {
      expect(api.updateReviewApplication).toHaveBeenCalled();
    });
    const payload = api.updateReviewApplication.mock.calls[0][1];
    expect(payload.gender).toBe('M');
    expect(payload.shirt.size).toBe('L');
    expect(payload.vet_type).toBe('Korea');
  });

  test('confirms accept with the applicant, type, duplicate warning, and status note', async () => {
    api.getReviewApplicationPossibleMatches.mockResolvedValue({
      threshold: 50,
      matches: [
        {
          source: 'main',
          id: 'vet-sample',
          type: 'Veteran',
          name: 'Sam Sample',
          score: 91,
          reasons: ['Same last name'],
          crossType: false,
        },
      ],
    });
    api.acceptReviewApplication.mockResolvedValue({
      application: { ...baseApplication, app_status: 'Accepted' },
      record: { _id: 'vet-sample' },
    });

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);
    fireEvent.change(field('app_status_note'), { target: { value: 'Phone number confirmed' } });
    expect(await screen.findByRole('link', { name: 'Sam Sample' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /accept into logistics/i }));

    expect(api.acceptReviewApplication).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog', { name: /accept into logistics/i });
    expect(dialog).toHaveTextContent('John Public');
    expect(dialog).toHaveTextContent(/veteran/i);
    expect(dialog).toHaveTextContent(/Sam Sample/);
    expect(dialog).toHaveTextContent(/possible duplicate/i);
    expect(dialog).toHaveTextContent(/phone number confirmed/i);

    await user.click(within(dialog).getByRole('button', { name: /accept into logistics/i }));
    await waitFor(() => {
      expect(api.acceptReviewApplication).toHaveBeenCalledWith('review-app-1', {
        app_status_note: 'Phone number confirmed',
      });
    });
  });

  test('requires a reject reason and shows it in the confirmation', async () => {
    api.updateReviewApplicationStatus.mockResolvedValue({
      ...baseApplication,
      app_status: 'Rejected',
      app_status_note: 'Outside the service area',
    });

    const user = userEvent.setup();
    render(<ReviewApplicationEditForm application={baseApplication} />);

    const rejectButton = screen.getByRole('button', { name: /^reject$/i });
    await user.click(rejectButton);
    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();

    const blocked = await screen.findByRole('dialog', { name: /reject/i });
    expect(within(blocked).getByRole('button', { name: /reject/i })).toBeDisabled();
    expect(within(blocked).getByText(/reason is required/i)).toBeInTheDocument();

    await user.click(within(blocked).getByRole('button', { name: /^cancel$/i }));
    await waitForElementToBeRemoved(blocked);
    expect(document.activeElement).toBe(rejectButton);
    fireEvent.change(field('app_status_note'), { target: { value: 'Outside the service area' } });
    await user.click(screen.getByRole('button', { name: /^reject$/i }));

    const dialog = await screen.findByRole('dialog', { name: /reject/i });
    expect(dialog).toHaveTextContent('John Public');
    expect(dialog).toHaveTextContent(/veteran/i);
    expect(dialog).toHaveTextContent(/outside the service area/i);
    expect(within(dialog).getByRole('button', { name: /reject/i })).toBeEnabled();

    await user.click(within(dialog).getByRole('button', { name: /reject/i }));
    await waitFor(() => {
      expect(api.updateReviewApplicationStatus).toHaveBeenCalledWith('review-app-1', {
        app_status: 'Rejected',
        app_status_note: 'Outside the service area',
      });
    });
  }, 15_000);

  test('confirms trash with destructive styling and explains the queue hide', async () => {
    api.updateReviewApplicationStatus.mockResolvedValue({
      ...baseApplication,
      app_status: 'Trash',
    });

    const user = userEvent.setup();
    render(
      <ReviewApplicationEditForm
        application={{
          ...baseApplication,
          type: 'GuardianApp',
          name: { first: 'Riley', middle: '', last: 'Sample', nickname: '' },
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /^trash$/i }));
    expect(api.updateReviewApplicationStatus).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog', { name: /trash/i });
    expect(within(dialog).getByText('Riley Sample')).toBeInTheDocument();
    expect(within(dialog).getByText(/guardian/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/hides the application from the queue/i)).toBeInTheDocument();

    const confirm = within(dialog).getByRole('button', { name: /trash/i });
    expect(confirm.className).toMatch(/MuiButton-colorError/);

    await user.click(confirm);
    await waitFor(() => {
      expect(api.updateReviewApplicationStatus).toHaveBeenCalledWith('review-app-1', {
        app_status: 'Trash',
        app_status_note: '',
      });
    });
  });

  test('labels a second accept as re-sync and warns that logistics will be overwritten', async () => {
    api.acceptReviewApplication.mockResolvedValue({
      application: { ...baseApplication, app_status: 'Accepted', accepted_as_rev: '4-logistics' },
      record: { _id: 'vet-1' },
    });

    const user = userEvent.setup();
    render(
      <ReviewApplicationEditForm
        application={{ ...baseApplication, app_status: 'Accepted', accepted_as_rev: '3-logistics' }}
      />
    );

    await user.click(screen.getByRole('button', { name: /re-sync to logistics/i }));
    expect(api.acceptReviewApplication).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog', { name: /re-sync to logistics/i });
    expect(dialog).toHaveTextContent('John Public');
    expect(dialog).toHaveTextContent(/veteran/i);
    expect(dialog).toHaveTextContent(/overwrite/i);
    expect(dialog).toHaveTextContent(/3-logistics/);

    await user.click(within(dialog).getByRole('button', { name: /re-sync/i }));
    await waitFor(() => {
      expect(api.acceptReviewApplication).toHaveBeenCalledWith('review-app-1', {
        app_status_note: '',
      });
    });
  });

  test('sizes applicant fields with Grid2 size props instead of legacy xs and md props', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../review-application-edit-form.js'),
      'utf8'
    );
    const tags = [...source.matchAll(/<Grid\b([^>]*)>/g)].map((match) => match[1]);
    const items = tags.filter((attrs) => !/\bcontainer\b/.test(attrs));

    expect(items.length).toBeGreaterThanOrEqual(27);
    for (const attrs of items) {
      expect(attrs).not.toMatch(/\bxs=/);
      expect(attrs).not.toMatch(/\bmd=/);
      expect(attrs).toMatch(/\bsize=\{\{/);
    }
  });
});
