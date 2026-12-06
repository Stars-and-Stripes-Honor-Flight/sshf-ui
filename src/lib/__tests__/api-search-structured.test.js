import * as generated from '@/schemas/generated';
import { catalogFixture, structuredResultsFixture } from '@/test/home-search-fixtures';

import { api } from '@/lib/api';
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

const exampleRequest = {
  types: ['Veteran'],
  text: 'smith',
  conditions: [{ field: 'flight.bus', op: 'is', value: 'Alpha Green' }],
  limit: 25,
};

describe('api search catalog and structured search', () => {
  beforeEach(() => {
    toast.error.mockClear();
  });

  test('getSearchCatalog GETs /search/catalog and returns the JSON payload', async () => {
    const payload = catalogFixture();
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(payload),
    });
    global.fetch = fetchMock;

    const result = await api.getSearchCatalog();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url).endsWith('/search/catalog')).toBe(true);
    expect(options.method).toBe('GET');
    expect(result).toEqual(payload);
  });

  test('postStructuredSearch POSTs the JSON body to /search/structured', async () => {
    const payload = structuredResultsFixture();
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(payload),
    });
    global.fetch = fetchMock;

    const result = await api.postStructuredSearch(exampleRequest);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url).endsWith('/search/structured')).toBe(true);
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(options.body)).toEqual(exampleRequest);
    expect(result).toEqual(payload);
  });

  test('getSearchCatalog shows a toast and rethrows when the request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    await expect(api.getSearchCatalog()).rejects.toThrow('Network error');
    expect(toast.error).toHaveBeenCalledWith('Failed to fetch search catalog: Network error');
  });

  test('postStructuredSearch shows a toast and rethrows when the request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    await expect(api.postStructuredSearch(exampleRequest)).rejects.toThrow('Network error');
    expect(toast.error).toHaveBeenCalledWith('Failed to run structured search: Network error');
  });
});

describe('structured search OpenAPI schemas', () => {
  test('parses a search catalog fixture', () => {
    expect(generated.SearchCatalog).toBeDefined();
    const catalog = catalogFixture();
    const parsed = generated.SearchCatalog.safeParse(catalog);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.version).toBe(catalog.version);
      expect(parsed.data.fields.find((entry) => entry.field === 'flight.bus').label).toBe('Bus');
      expect(parsed.data.operatorsByType.enum).toContain('is');
    }
  });

  test('parses a structured search result fixture with a color bus label', () => {
    expect(generated.StructuredSearchResults).toBeDefined();
    const results = structuredResultsFixture({ bookmark: 'bookmark-page-2' });
    const parsed = generated.StructuredSearchResults.safeParse(results);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.rows[0].name).toBe('Alex Example');
      expect(parsed.data.rows[0].bus).toBe('Alpha Green');
      expect(parsed.data.rows[1].type).toBe('Guardian');
      expect(parsed.data.bookmark).toBe('bookmark-page-2');
      expect(parsed.data.catalogVersion).toBe(results.catalogVersion);
    }

    const lastPage = generated.StructuredSearchResults.safeParse(
      structuredResultsFixture({ rows: [], bookmark: null })
    );
    expect(lastPage.success).toBe(true);
  });

  test('rejects a catalog field type outside the enum and a result with no bookmark', () => {
    const catalog = catalogFixture();
    catalog.fields[0].type = 'markdown';
    expect(generated.SearchCatalog.safeParse(catalog).success).toBe(false);

    const results = structuredResultsFixture();
    delete results.bookmark;
    expect(generated.StructuredSearchResults.safeParse(results).success).toBe(false);
  });

  test('accepts a structured request, defaults limit to 25, and rejects limits outside 1-100', () => {
    expect(generated.StructuredSearchRequest).toBeDefined();

    const parsed = generated.StructuredSearchRequest.safeParse({
      types: ['Veteran'],
      text: 'smith',
      conditions: [{ field: 'flight.id', op: 'contains', value: 'Nov-2026' }],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.limit).toBe(25);
    }

    expect(generated.StructuredSearchRequest.safeParse({ ...exampleRequest, limit: 100 }).success).toBe(true);
    expect(generated.StructuredSearchRequest.safeParse({ ...exampleRequest, limit: 0 }).success).toBe(false);
    expect(generated.StructuredSearchRequest.safeParse({ ...exampleRequest, limit: 101 }).success).toBe(false);
    expect(generated.StructuredSearchRequest.safeParse({ ...exampleRequest, types: ['Other'] }).success).toBe(false);
  });

  test('rejects requests outside the stricter structured search contract', () => {
    const schema = generated.StructuredSearchRequest;
    expect(schema.safeParse({ types: ['Veteran', 'Guardian'], text: 'smith', limit: 25 }).success).toBe(true);
    expect(schema.safeParse({ types: [], text: 'smith' }).success).toBe(false);
    expect(schema.safeParse({ types: ['Veteran'], text: 'a'.repeat(201) }).success).toBe(false);
    expect(schema.safeParse({
      types: ['Veteran'],
      conditions: Array.from({ length: 26 }, (_, index) => ({
        field: 'flight.id',
        op: 'contains',
        value: `F${index}`,
      })),
    }).success).toBe(false);
    expect(schema.safeParse({
      types: ['Veteran'],
      conditions: [{ field: 'flight.id', op: 'regex', value: 'Nov' }],
    }).success).toBe(false);
    expect(schema.safeParse({ types: ['Veteran'], bookmark: 'x'.repeat(2001) }).success).toBe(false);
    expect(schema.safeParse({ types: ['Veteran'], bookmark: 'x'.repeat(2000) }).success).toBe(true);
  });
});
