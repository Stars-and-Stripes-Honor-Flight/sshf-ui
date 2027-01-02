/** @jest-environment node */

import {
  friendlyForbiddenMessage,
  FULL_ONLY_PERMISSIONS,
  hasFullAccess,
  hasPermission,
  PERMISSIONS,
  requiredPermissionForPath,
} from '@/lib/auth/permissions';

describe('permission helpers', () => {
  test('can() is true only when the permission is in the API summary', () => {
    const permissions = [PERMISSIONS.RECORDS_READ, PERMISSIONS.EXPORTS_READ];
    expect(PERMISSIONS.EXPORTS_ADMIN).toBe('exports:admin');
    expect(hasPermission(permissions, PERMISSIONS.RECORDS_READ)).toBe(true);
    expect(hasPermission(permissions, PERMISSIONS.RECORDS_WRITE)).toBe(false);
    expect(hasPermission(permissions, PERMISSIONS.EXPORTS_ADMIN)).toBe(false);
    expect(hasPermission(undefined, PERMISSIONS.RECORDS_READ)).toBe(false);
  });

  test('full access is the FULL-only permissions, not a Workspace group', () => {
    expect(FULL_ONLY_PERMISSIONS).toEqual([
      PERMISSIONS.RECORDS_DELETE,
      PERMISSIONS.DOCUMENTS_ADMIN,
      PERMISSIONS.FLIGHTS_MANAGE,
      PERMISSIONS.EXPORTS_ADMIN,
    ]);
    const write = [PERMISSIONS.RECORDS_READ, PERMISSIONS.RECORDS_WRITE, PERMISSIONS.EXPORTS_READ];
    const missingExportsAdmin = [
      ...write,
      PERMISSIONS.RECORDS_DELETE,
      PERMISSIONS.DOCUMENTS_ADMIN,
      PERMISSIONS.FLIGHTS_MANAGE,
    ];
    const full = [...write, ...FULL_ONLY_PERMISSIONS];
    expect(hasFullAccess(write)).toBe(false);
    expect(hasFullAccess(missingExportsAdmin)).toBe(false);
    expect(hasFullAccess(full)).toBe(true);
  });

  test('maps routes to the permission the API enforces', () => {
    expect(requiredPermissionForPath('/search')).toBe(PERMISSIONS.RECORDS_READ);
    expect(requiredPermissionForPath('/veterans/details')).toBe(PERMISSIONS.RECORDS_READ);
    expect(requiredPermissionForPath('/veterans/create')).toBe(PERMISSIONS.RECORDS_WRITE);
    expect(requiredPermissionForPath('/guardians/create')).toBe(PERMISSIONS.RECORDS_WRITE);
    expect(requiredPermissionForPath('/flights/details')).toBe(PERMISSIONS.RECORDS_READ);
    expect(requiredPermissionForPath('/flights/create')).toBe(PERMISSIONS.FLIGHTS_MANAGE);
    expect(requiredPermissionForPath('/exports/flight')).toBe(PERMISSIONS.EXPORTS_READ);
    expect(requiredPermissionForPath('/tools/query')).toBe(PERMISSIONS.RECORDS_READ);
    expect(requiredPermissionForPath('/review/applications')).toBe(PERMISSIONS.APPLICATIONS_REVIEW);
    expect(requiredPermissionForPath('/review/applications/detail')).toBe(PERMISSIONS.APPLICATIONS_REVIEW);
    expect(requiredPermissionForPath('/settings/account')).toBeNull();
    expect(requiredPermissionForPath('/settings/data-export')).toBe(PERMISSIONS.EXPORTS_ADMIN);
    expect(requiredPermissionForPath('/settings/data-export/sub')).toBe(PERMISSIONS.EXPORTS_ADMIN);
    expect(requiredPermissionForPath('/')).toBeNull();
  });

  test('requires exports:read for /reports', () => {
    expect(requiredPermissionForPath('/reports')).toBe(PERMISSIONS.EXPORTS_READ);
  });
});

describe('friendlyForbiddenMessage', () => {
  const denial = friendlyForbiddenMessage({
    message: 'Forbidden: requires permission records:delete',
    requiredPermission: 'records:delete',
  });

  test('never names the required permission or raw Forbidden text', () => {
    expect(denial).not.toMatch(/records:delete/);
    expect(denial).not.toMatch(/Forbidden: requires permission/);
    expect(denial).not.toMatch(/localhost/i);
    expect(
      friendlyForbiddenMessage({
        message: 'Forbidden: requires permission records:delete',
        requiredPermission: 'records:delete',
      })
    ).toBe(denial);
  });

  test('uses the shared access-denied wording and names an SSHF administrator', () => {
    expect(denial).toMatch(/don't have access to this page/i);
    expect(denial).toMatch(/signed in/i);
    expect(denial).toMatch(/contact an SSHF administrator/i);
  });

  test('uses the same safe copy when the API denies the account', () => {
    const message = friendlyForbiddenMessage({ message: 'Forbidden: Account not permitted' });
    expect(message).toBe(denial);
    expect(message).not.toMatch(/Account not permitted/);
    expect(message).toMatch(/contact an SSHF administrator/i);
  });

  test('falls back to the same safe authorization message', () => {
    expect(friendlyForbiddenMessage({})).toBe(denial);
  });

  test('never names exports:admin when an export permission is denied', () => {
    const message = friendlyForbiddenMessage({
      message: 'Forbidden: requires permission exports:admin',
      requiredPermission: 'exports:admin',
    });
    expect(message).toBe(denial);
    expect(message).not.toMatch(/exports:admin/);
    expect(message).not.toMatch(/Forbidden: requires permission/);
  });
});
