import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { usePersonRecordDetail } from '../use-person-record-detail';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  usePathname: () => '/veterans/details',
  useSearchParams: () => ({ get: () => null }),
}));

function failure(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function DetailHarness({ id, entityLabel = 'veteran', load }) {
  const detail = usePersonRecordDetail({ id, entityLabel, load });

  return (
    <div>
      <div data-testid="loading">{detail.loading ? 'loading' : 'ready'}</div>
      <div data-testid="error">{detail.error ? detail.error.message : ''}</div>
      <div data-testid="status">{detail.error?.status ?? ''}</div>
      <div data-testid="name">{detail.record?.name?.first || ''}</div>
      <button type="button" onClick={detail.retry}>
        Retry
      </button>
    </div>
  );
}

describe('usePersonRecordDetail', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test('loads the record for the current id', async () => {
    const load = jest.fn().mockResolvedValue({ name: { first: 'Robert', last: 'Miller' } });

    render(<DetailHarness id="veteran-robert-miller" load={load} />);

    expect(await screen.findByTestId('name')).toHaveTextContent('Robert');
    expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    expect(screen.getByTestId('error')).toHaveTextContent('');
    expect(load).toHaveBeenCalledWith('veteran-robert-miller');
  });

  test('reports a missing id without calling the loader', async () => {
    const load = jest.fn();

    render(<DetailHarness id={null} load={load} />);

    expect(await screen.findByTestId('error')).toHaveTextContent('No veteran ID provided');
    expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    expect(load).not.toHaveBeenCalled();
  });

  test('keeps a safe load error and retries the same id', async () => {
    const user = userEvent.setup();
    const load = jest
      .fn()
      .mockRejectedValueOnce(failure(500, 'database exploded: secret detail'))
      .mockResolvedValueOnce({ name: { first: 'Robert' } });

    render(<DetailHarness id="veteran-robert-miller" load={load} />);

    expect(await screen.findByTestId('error')).toHaveTextContent(
      'Something went wrong while loading this veteran.'
    );
    expect(screen.getByTestId('error')).not.toHaveTextContent('secret detail');
    expect(screen.getByTestId('status')).toHaveTextContent('500');

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByTestId('name')).toHaveTextContent('Robert');
    await waitFor(() => {
      expect(load).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByTestId('error')).toHaveTextContent('');
  });

  test('ignores a response that arrives after the id changes', async () => {
    let resolveFirst;
    const first = new Promise((resolve) => {
      resolveFirst = resolve;
    });
    const load = jest
      .fn()
      .mockImplementationOnce(() => first)
      .mockResolvedValueOnce({ name: { first: 'Patricia' } });

    const { rerender } = render(<DetailHarness id="veteran-stale" load={load} />);
    rerender(<DetailHarness id="veteran-current" load={load} />);

    resolveFirst({ name: { first: 'Stale' } });

    expect(await screen.findByTestId('name')).toHaveTextContent('Patricia');
    expect(screen.queryByText('Stale')).not.toBeInTheDocument();
    expect(load).toHaveBeenNthCalledWith(1, 'veteran-stale');
    expect(load).toHaveBeenNthCalledWith(2, 'veteran-current');
  });

  test('does not log the raw error when the load is forbidden', async () => {
    const load = jest.fn().mockRejectedValue(failure(403, 'You do not have permission to do that. This action requires records:read.'));

    render(<DetailHarness id="veteran-robert-miller" load={load} />);

    expect(await screen.findByTestId('status')).toHaveTextContent('403');
    expect(console.error.mock.calls.flat().some((arg) => arg instanceof Error)).toBe(false);
    expect(console.error.mock.calls.flat().join(' ')).not.toMatch(/records:read/);
  });

  test('ignores an error that arrives after the id changes', async () => {
    let rejectFirst;
    const first = new Promise((_, reject) => {
      rejectFirst = reject;
    });
    const load = jest
      .fn()
      .mockImplementationOnce(() => first)
      .mockResolvedValueOnce({ name: { first: 'Patricia' } });

    const { rerender } = render(<DetailHarness id="veteran-stale" load={load} />);
    rerender(<DetailHarness id="veteran-current" load={load} />);

    rejectFirst(failure(500, 'stale failure'));

    expect(await screen.findByTestId('name')).toHaveTextContent('Patricia');
    expect(screen.getByTestId('error')).toHaveTextContent('');
  });
});
