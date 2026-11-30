import { api } from '@/lib/api';

describe('reports API client', () => {
  test('exposes listReports and runReport', () => {
    expect(typeof api.listReports).toBe('function');
    expect(typeof api.runReport).toBe('function');
  });
});
