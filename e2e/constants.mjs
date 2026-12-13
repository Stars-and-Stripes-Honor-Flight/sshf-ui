/** Fake API origin intercepted in Playwright; never hits the network. */
export const E2E_API_ORIGIN = 'https://e2e-mock.sshf.test';

export const E2E_GOOGLE_USERINFO = 'https://www.googleapis.com/oauth2/v3/userinfo';

export const E2E_PERMISSIONS = {
  email: 'e2e.user@example.com',
  hasAccess: true,
  roles: ['FULL'],
  permissions: [
    'records:read',
    'records:write',
    'records:delete',
    'exports:read',
    'flights:manage',
    'documents:admin',
  ],
  evaluatedAt: '2026-12-01T12:00:00.000Z',
  expiresAt: '2026-12-01T12:30:00.000Z',
};