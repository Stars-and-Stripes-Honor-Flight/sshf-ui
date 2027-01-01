import { apiErrorMessage, recordLoadMessage } from '@/lib/api-error';
import { toast } from '@/components/core/toaster';

jest.mock('@/components/core/toaster', () => ({
  toast: {
    error: jest.fn(),
  },
}));

jest.mock('@/lib/auth/domain/tokenManager', () => ({
  tokenManager: {
    getValidToken: jest.fn().mockResolvedValue('test-token'),
    hasRefreshSession: jest.fn(() => false),
    refreshToken: jest.fn(),
    clearTokens: jest.fn(),
  },
}));

describe('ApiClient throws and does not toast', () => {
  let api;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    jest.isolateModules(() => {
      api = require('@/lib/api').api;
    });
  });

  test('getVeteran rejects and does not toast', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    await expect(api.getVeteran('vet-1')).rejects.toThrow('Network error');
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('updateVeteran rejects and does not toast', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: 'write failed: secret detail' }),
    });

    await expect(api.updateVeteran('vet-1', { _rev: '1-abc' })).rejects.toMatchObject({
      status: 500,
      message: 'write failed: secret detail',
    });
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe('apiErrorMessage', () => {
  test('shows the shared 403 copy and never leaks a permission name', () => {
    const error = new Error('You do not have permission to do that. This action requires records:write.');
    error.status = 403;

    const message = apiErrorMessage(error, 'Could not save.');
    expect(message).toMatch(/don't have access to this page/i);
    expect(message).toMatch(/contact an SSHF administrator/i);
    expect(message).not.toMatch(/records:write/);
    expect(message).not.toBe('Could not save.');
  });

  test('uses the caller fallback for other failures so raw backend text stays off the screen', () => {
    const error = new Error('write failed: secret detail');
    error.status = 500;

    expect(apiErrorMessage(error, 'Could not save.')).toBe('Could not save.');
  });
});

describe('recordLoadMessage', () => {
  test('describes a missing record, a forbidden read, and a generic failure', () => {
    const missing = new Error('not found: secret');
    missing.status = 404;
    const forbidden = new Error('You do not have permission to do that. This action requires records:read.');
    forbidden.status = 403;
    const failed = new Error('database exploded: secret');
    failed.status = 500;

    expect(recordLoadMessage(missing, 'veteran')).toBe('This veteran is not in the system.');
    expect(recordLoadMessage(forbidden, 'veteran')).toMatch(/don't have access to this page/i);
    expect(recordLoadMessage(forbidden, 'veteran')).not.toMatch(/records:read/);
    expect(recordLoadMessage(failed, 'guardian')).toBe('Something went wrong while loading this guardian.');
  });
});
