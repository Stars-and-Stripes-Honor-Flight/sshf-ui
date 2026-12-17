import * as generated from '@/schemas/generated';
import { catalogFixture, interpretResultFixture, structuredResultsFixture } from '@/test/home-search-fixtures';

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

  test('getSearchCatalog rethrows and does not toast when the request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    await expect(api.getSearchCatalog()).rejects.toThrow('Network error');
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('postStructuredSearch rethrows and does not toast when the request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    await expect(api.postStructuredSearch(exampleRequest)).rejects.toThrow('Network error');
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('postInterpretSearch POSTs the JSON body to /search/interpret and returns the payload', async () => {
    const payload = interpretResultFixture();
    const requestBody = {
      question: 'veterans from Sample City on F23 who still need a jacket',
      flights: [{ name: 'F23', flight_date: '2026-11-04' }],
    };
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(payload),
    });
    global.fetch = fetchMock;

    const result = await api.postInterpretSearch(requestBody);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url).endsWith('/search/interpret')).toBe(true);
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(options.body)).toEqual(requestBody);
    expect(result).toEqual(payload);
  });

  test('postInterpretSearch rethrows and does not toast when the request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    await expect(api.postInterpretSearch({ question: 'veterans without a flight' })).rejects.toThrow(
      'Network error'
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('postInterpretSearch attaches status 422 and dropped array on 422 responses without toasting', async () => {
    const dropped = [{ clause: 'tall', reason: 'No height field exists in catalog' }];
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: () =>
        Promise.resolve({
          error: 'Could not map question to any supported search filter',
          dropped,
        }),
    });

    await expect(api.postInterpretSearch({ question: 'tall veterans' })).rejects.toMatchObject({
      status: 422,
      dropped,
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  test('postInterpretSearch attaches status 400 and error message on 400 responses without toasting', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ error: 'Social Security numbers are not allowed.' }),
    });

    await expect(api.postInterpretSearch({ question: '123-45-6789' })).rejects.toMatchObject({
      status: 400,
      message: 'Social Security numbers are not allowed.',
    });
    expect(toast.error).not.toHaveBeenCalled();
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

  test('SearchCatalog parses with features.interpret true, false, or omitted', () => {
    expect(generated.SearchCatalog.safeParse(catalogFixture()).success).toBe(true);
    expect(generated.SearchCatalog.safeParse(catalogFixture({ features: { interpret: true } })).success).toBe(true);
    expect(generated.SearchCatalog.safeParse(catalogFixture({ features: { interpret: false } })).success).toBe(true);
  });

  test('SearchInterpretRequest validates question and flights caps', () => {
    expect(generated.SearchInterpretRequest).toBeDefined();
    expect(
      generated.SearchInterpretRequest.safeParse({
        question: 'veterans from Sample City on F23',
        flights: [{ name: 'F23', flight_date: '2026-11-04' }],
      }).success
    ).toBe(true);
    expect(generated.SearchInterpretRequest.safeParse({ question: '' }).success).toBe(false);
    expect(generated.SearchInterpretRequest.safeParse({ question: 'a'.repeat(501) }).success).toBe(false);
    expect(
      generated.SearchInterpretRequest.safeParse({
        question: 'veterans on F23',
        flights: Array.from({ length: 50 }, (_, index) => ({ name: `F${index + 1}` })),
      }).success
    ).toBe(true);
    expect(
      generated.SearchInterpretRequest.safeParse({
        question: 'veterans on F23',
        flights: Array.from({ length: 51 }, (_, index) => ({ name: `F${index + 1}` })),
      }).success
    ).toBe(false);
  });

  test('SearchInterpretResult and PostSearchInterpret422 parse valid payloads and reject oversized fields', () => {
    expect(generated.SearchInterpretResult).toBeDefined();
    expect(generated.PostSearchInterpret422).toBeDefined();

    expect(generated.SearchInterpretResult.safeParse(interpretResultFixture()).success).toBe(true);
    expect(
      generated.SearchInterpretResult.safeParse(
        interpretResultFixture({
          dropped: [{ clause: 'tall', reason: 'No height field' }],
        })
      ).success
    ).toBe(true);
    expect(
      generated.SearchInterpretResult.safeParse(
        interpretResultFixture({ explanation: 'a'.repeat(301) })
      ).success
    ).toBe(false);
    expect(
      generated.SearchInterpretResult.safeParse(
        interpretResultFixture({
          structured: { types: [], text: '', conditions: [] },
        })
      ).success
    ).toBe(false);

    expect(
      generated.PostSearchInterpret422.safeParse({
        error: 'No filters survived',
        dropped: [{ clause: 'tall', reason: 'Unsupported' }],
      }).success
    ).toBe(true);
  });
});
