import { test, expect } from '@playwright/test';

const DOCUMENT_PATHS = [
  '/',
  '/auth/domain/sign-in',
  '/review/applications',
  '/review/applications/detail?id=review-app-1',
  '/veterans',
];

test.describe('Document responses forbid framing', () => {
  for (const documentPath of DOCUMENT_PATHS) {
    test(`GET ${documentPath} as a cross-site iframe sends X-Frame-Options DENY and frame-ancestors none`, async ({
      request,
    }) => {
      const response = await request.get(documentPath, {
        headers: {
          'Sec-Fetch-Dest': 'iframe',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'cross-site',
        },
      });

      expect(response.status()).toBe(200);
      expect(response.headers()['content-type'] || '').toMatch(/text\/html/i);
      expect(response.headers()['x-frame-options'] || '').toMatch(/^DENY$/i);
      expect(response.headers()['content-security-policy'] || '').toMatch(/frame-ancestors\s+'none'/i);
    });
  }

  test('a top-level navigation to the review screen also forbids framing', async ({ request }) => {
    const response = await request.get('/review/applications/detail?id=review-app-1', {
      maxRedirects: 0,
    });

    expect(response.status()).toBe(200);
    expect(response.headers()['x-frame-options'] || '').toMatch(/^DENY$/i);
    expect(response.headers()['content-security-policy'] || '').toMatch(/frame-ancestors\s+'none'/i);
  });
});
