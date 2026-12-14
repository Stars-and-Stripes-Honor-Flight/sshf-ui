import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { paths } from '@/paths';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { toast } from '@/components/core/toaster';
import { ReviewPossibleMatches } from '@/components/main/review/review-possible-matches';

/**
 * Possible duplicates for one review application (issue #301).
 *
 * `ReviewPossibleMatches` takes `{ application }` (`_id`, `app_status`) and calls
 * `api.getReviewApplicationPossibleMatches(application._id)` only when
 * `can(PERMISSIONS.APPLICATIONS_REVIEW)` and the status is New, Hold, or missing
 * (missing counts as New). Accepted, Rejected, and Trash do not fetch.
 *
 * A non-empty `matches` list is a standard warning Alert, "Possible duplicates found",
 * with one list item per match: name (same-tab link), type label, source label,
 * the integer score, and reasons joined with ", ". `crossType` adds "Other type"
 * on that row only. The threshold is not rendered. Dismissal is the Alert close
 * button and lasts for this mount. An empty list, a failed load, and the in-flight
 * request render no alert. The edit form shows the load-failed alert; this list must not toast.
 *
 * Type labels follow the review list's formatApplicationType: Veteran and VeteranApp
 * display "Veteran"; Guardian and GuardianApp display "Guardian".
 * Source labels: main → "Logistics", review → "Review queue".
 * Links: main Veteran → veterans.details, main Guardian → guardians.details,
 * review (either app type) → review.applications.detail.
 */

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

const sampleBody = {
  threshold: 50,
  matches: [
    {
      source: 'main',
      id: 'vet-1',
      type: 'Veteran',
      name: 'Ada Lovelace',
      score: 87,
      reasons: ['Same last name', 'Same birth date'],
      crossType: false,
    },
    {
      source: 'main',
      id: 'grd-2',
      type: 'Guardian',
      name: 'Gus Hopper',
      score: 73,
      reasons: ['Same phone', 'different record type'],
      crossType: true,
    },
    {
      source: 'review',
      id: 'app-vet-3',
      type: 'VeteranApp',
      name: 'Vera Lane',
      score: 91,
      reasons: ['Same last name', 'Same address'],
      crossType: false,
    },
    {
      source: 'review',
      id: 'app-grd-4',
      type: 'GuardianApp',
      name: 'Gina Ruiz',
      score: 66,
      reasons: ['Same last name'],
      crossType: false,
    },
  ],
};

function renderMatches(application, { onAccept = jest.fn() } = {}) {
  const view = render(
    <>
      <ReviewPossibleMatches application={application} />
      <button type="button" onClick={onAccept}>
        Accept into logistics
      </button>
    </>
  );
  return { ...view, onAccept };
}

function rowFor(alert, name) {
  const link = within(alert).getByRole('link', { name });
  const row = link.closest('[role="listitem"], li');
  expect(row).not.toBeNull();
  return row;
}

async function flushEffects() {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
}

describe('ReviewPossibleMatches', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCan.mockImplementation(() => true);
  });

  test('shows a warning alert with each match field and a same-tab link', async () => {
    api.getReviewApplicationPossibleMatches.mockResolvedValue(sampleBody);
    renderMatches({ _id: 'review-app-1', app_status: 'New' });

    const alert = await screen.findByRole('alert', { name: /possible duplicates found/i });
    expect(alert).toHaveTextContent('Possible duplicates found');
    expect(alert).not.toHaveAttribute('aria-label');
    expect(alert.className).toMatch(/MuiAlert-standardWarning/);
    expect(within(alert).getAllByRole('listitem')).toHaveLength(4);

    const ada = within(alert).getByRole('link', { name: 'Ada Lovelace' });
    expect(ada).toHaveAttribute('href', paths.main.veterans.details('vet-1'));
    expect(ada).not.toHaveAttribute('target', '_blank');
    const adaRow = rowFor(alert, 'Ada Lovelace');
    expect(within(adaRow).getByText('Veteran')).toBeInTheDocument();
    expect(adaRow).toHaveTextContent('Logistics');
    expect(adaRow).toHaveTextContent('Score: 87');
    expect(adaRow).toHaveTextContent('Same last name, Same birth date');

    const gus = within(alert).getByRole('link', { name: 'Gus Hopper' });
    expect(gus).toHaveAttribute('href', paths.main.guardians.details('grd-2'));
    expect(gus).not.toHaveAttribute('target', '_blank');
    const gusRow = rowFor(alert, 'Gus Hopper');
    expect(within(gusRow).getByText('Guardian')).toBeInTheDocument();
    expect(gusRow).toHaveTextContent('Logistics');
    expect(gusRow).toHaveTextContent('Score: 73');
    expect(gusRow).toHaveTextContent('Same phone');

    const vera = within(alert).getByRole('link', { name: 'Vera Lane' });
    expect(vera).toHaveAttribute('href', paths.main.review.applications.detail('app-vet-3'));
    expect(vera).not.toHaveAttribute('target', '_blank');
    const veraRow = rowFor(alert, 'Vera Lane');
    expect(within(veraRow).getByText('Veteran')).toBeInTheDocument();
    expect(veraRow).not.toHaveTextContent('Veteran application');
    expect(veraRow).toHaveTextContent('Review queue');
    expect(veraRow).toHaveTextContent('Score: 91');
    expect(veraRow).toHaveTextContent('Same last name, Same address');

    const gina = within(alert).getByRole('link', { name: 'Gina Ruiz' });
    expect(gina).toHaveAttribute('href', paths.main.review.applications.detail('app-grd-4'));
    expect(gina).not.toHaveAttribute('target', '_blank');
    const ginaRow = rowFor(alert, 'Gina Ruiz');
    expect(within(ginaRow).getByText('Guardian')).toBeInTheDocument();
    expect(ginaRow).not.toHaveTextContent('Guardian application');
    expect(ginaRow).toHaveTextContent('Review queue');
    expect(ginaRow).toHaveTextContent('Score: 66');

    expect(api.getReviewApplicationPossibleMatches).toHaveBeenCalledWith('review-app-1');
  });

  test('shows Other type only when crossType is true', async () => {
    api.getReviewApplicationPossibleMatches.mockResolvedValue(sampleBody);
    renderMatches({ _id: 'review-app-1', app_status: 'New' });

    const alert = await screen.findByRole('alert');
    const gusRow = rowFor(alert, 'Gus Hopper');
    expect(within(gusRow).getByText('Other type')).toBeInTheDocument();
    expect(gusRow).toHaveTextContent('different record type');
    expect(within(rowFor(alert, 'Ada Lovelace')).queryByText('Other type')).not.toBeInTheDocument();
    expect(within(rowFor(alert, 'Vera Lane')).queryByText('Other type')).not.toBeInTheDocument();
    expect(within(rowFor(alert, 'Gina Ruiz')).queryByText('Other type')).not.toBeInTheDocument();
    expect(screen.getAllByText('Other type')).toHaveLength(1);
  });

  test('does not display the threshold', async () => {
    api.getReviewApplicationPossibleMatches.mockResolvedValue(sampleBody);
    renderMatches({ _id: 'review-app-1', app_status: 'New' });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Score: 87');
    expect(alert).not.toHaveTextContent(/\b50\b/);
    expect(screen.queryByText(/threshold/i)).not.toBeInTheDocument();
  });

  test('renders nothing when matches is empty', async () => {
    let resolveMatches;
    api.getReviewApplicationPossibleMatches.mockReturnValue(
      new Promise((resolve) => {
        resolveMatches = resolve;
      })
    );
    renderMatches({ _id: 'review-app-1', app_status: 'New' });

    await waitFor(() => {
      expect(api.getReviewApplicationPossibleMatches).toHaveBeenCalledWith('review-app-1');
    });

    await act(async () => {
      resolveMatches({ threshold: 50, matches: [] });
    });
    await flushEffects();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/possible duplicates found/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  test.each(['New', 'Hold'])('fetches possible matches when status is %s', async (status) => {
    api.getReviewApplicationPossibleMatches.mockResolvedValue({ threshold: 50, matches: [] });
    renderMatches({ _id: 'review-app-1', app_status: status });

    await waitFor(() => {
      expect(api.getReviewApplicationPossibleMatches).toHaveBeenCalledWith('review-app-1');
    });
  });

  test('fetches possible matches when status is missing', async () => {
    api.getReviewApplicationPossibleMatches.mockResolvedValue({ threshold: 50, matches: [] });
    renderMatches({ _id: 'review-app-1' });

    await waitFor(() => {
      expect(api.getReviewApplicationPossibleMatches).toHaveBeenCalledWith('review-app-1');
    });
  });

  test.each(['Accepted', 'Rejected', 'Trash'])('does not fetch possible matches when status is %s', async (status) => {
    renderMatches({ _id: 'review-app-1', app_status: status });
    await flushEffects();

    expect(api.getReviewApplicationPossibleMatches).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('does not fetch without applications:review', async () => {
    mockCan.mockImplementation((permission) => permission !== PERMISSIONS.APPLICATIONS_REVIEW);
    renderMatches({ _id: 'review-app-1', app_status: 'New' });
    await flushEffects();

    expect(mockCan).toHaveBeenCalledWith(PERMISSIONS.APPLICATIONS_REVIEW);
    expect(api.getReviewApplicationPossibleMatches).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('dismiss hides the alert for this view and leaves Accept available', async () => {
    api.getReviewApplicationPossibleMatches.mockResolvedValue(sampleBody);
    const user = userEvent.setup();
    const { rerender, onAccept } = renderMatches({ _id: 'review-app-1', app_status: 'New' });

    const alert = await screen.findByRole('alert');
    await user.click(within(alert).getByRole('button', { name: /close/i }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/possible duplicates found/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const accept = screen.getByRole('button', { name: /accept into logistics/i });
    expect(accept).toBeEnabled();
    await user.click(accept);
    expect(onAccept).toHaveBeenCalledTimes(1);

    rerender(
      <>
        <ReviewPossibleMatches application={{ _id: 'review-app-1', app_status: 'New' }} />
        <button type="button" onClick={onAccept}>
          Accept into logistics
        </button>
      </>
    );

    await flushEffects();
    expect(screen.queryByText(/possible duplicates found/i)).not.toBeInTheDocument();
  });

  test('shows the alert again when a different application is opened after dismiss', async () => {
    api.getReviewApplicationPossibleMatches.mockImplementation(async (id) => {
      if (id === 'review-app-2') {
        return {
          threshold: 50,
          matches: [
            {
              source: 'main',
              id: 'vet-2',
              type: 'Veteran',
              name: 'Bea Other',
              score: 80,
              reasons: ['Same last name'],
              crossType: false,
            },
          ],
        };
      }
      return sampleBody;
    });

    const user = userEvent.setup();
    const { rerender } = renderMatches({ _id: 'review-app-1', app_status: 'New' });

    const alert = await screen.findByRole('alert');
    await user.click(within(alert).getByRole('button', { name: /close/i }));
    expect(screen.queryByText(/possible duplicates found/i)).not.toBeInTheDocument();

    rerender(
      <>
        <ReviewPossibleMatches application={{ _id: 'review-app-2', app_status: 'New' }} />
        <button type="button">Accept into logistics</button>
      </>
    );

    expect(await screen.findByRole('alert', { name: /possible duplicates found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bea Other' })).toBeInTheDocument();
  });

  test('shows no alert while possible matches are loading', async () => {
    let resolveMatches;
    api.getReviewApplicationPossibleMatches.mockReturnValue(
      new Promise((resolve) => {
        resolveMatches = resolve;
      })
    );
    renderMatches({ _id: 'review-app-1', app_status: 'Hold' });

    await waitFor(() => {
      expect(api.getReviewApplicationPossibleMatches).toHaveBeenCalledWith('review-app-1');
    });
    expect(screen.queryByText(/possible duplicates found/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /accept into logistics/i })).toBeEnabled();

    resolveMatches(sampleBody);
    expect(await screen.findByText(/possible duplicates found/i)).toBeInTheDocument();
  });

  test('shows no alert when loading possible matches fails', async () => {
    let rejectMatches;
    api.getReviewApplicationPossibleMatches.mockReturnValue(
      new Promise((_, reject) => {
        rejectMatches = reject;
      })
    );
    renderMatches({ _id: 'review-app-1', app_status: 'New' });

    await waitFor(() => {
      expect(api.getReviewApplicationPossibleMatches).toHaveBeenCalledWith('review-app-1');
    });

    await act(async () => {
      rejectMatches(new Error('Network error'));
    });
    await flushEffects();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/possible duplicates found/i)).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /accept into logistics/i })).toBeEnabled();
  });
});
