import {
  assembleBirthDateFromParts,
  fixPhone,
  normalizeGender,
  normalizeReviewApplicationFields,
  normalizeServiceBranchForLogistics,
  normalizeState,
  parseLegacyDate,
  prepareReviewApplicationPayload,
} from '@/lib/review/normalize';

describe('review normalize helpers', () => {
  test('fixPhone formats ten-digit numbers', () => {
    expect(fixPhone('6085551234')).toBe('608-555-1234');
    expect(fixPhone('(608) 555-1234')).toBe('608-555-1234');
    expect(fixPhone('')).toBe('');
  });

  test('parseLegacyDate accepts MM/DD/YYYY and ISO dates', () => {
    expect(parseLegacyDate('05/17/1948')).toBe('1948-05-17');
    expect(parseLegacyDate('1948-05-17')).toBe('1948-05-17');
    expect(parseLegacyDate('invalid')).toBe('');
  });

  test('assembleBirthDateFromParts matches legacy vetedit validation', () => {
    expect(assembleBirthDateFromParts({ year: '1948', month: '5', day: '17' })).toBe('1948-05-17');
    expect(assembleBirthDateFromParts({ year: '', month: '', day: '' })).toBe('');
    expect(assembleBirthDateFromParts({ year: '1948', month: '2', day: '31' })).toBe('');
  });

  test('normalizeGender uses first letter like legacy accept', () => {
    expect(normalizeGender('Female')).toBe('F');
    expect(normalizeGender('male')).toBe('M');
    // Blank input must stay blank. Issue #345: do not invent "M".
    expect(['', undefined]).toContain(normalizeGender(''));
    expect(['', undefined]).toContain(normalizeGender(undefined));
  });

  test('normalizeState uppercases state codes', () => {
    expect(normalizeState('wi')).toBe('WI');
  });

  test('normalizeServiceBranchForLogistics clears Unknown', () => {
    expect(normalizeServiceBranchForLogistics('Unknown')).toBe('');
    expect(normalizeServiceBranchForLogistics('Army')).toBe('Army');
  });

  test('prepareReviewApplicationPayload merges and normalizes phones and state', () => {
    const existing = {
      _id: 'abc',
      type: 'VeteranApp',
      name: { first: 'John', last: 'Public' },
      address: { state: 'wi', phone_day: '6085551234' },
    };
    const form = {
      address: { city: 'Madison' },
    };
    const payload = prepareReviewApplicationPayload(existing, form);
    expect(payload.address.city).toBe('Madison');
    expect(payload.address.state).toBe('WI');
    expect(payload.address.phone_day).toBe('608-555-1234');
  });

  test('normalizeReviewApplicationFields normalizes gender', () => {
    const result = normalizeReviewApplicationFields({ gender: 'Female' });
    expect(result.gender).toBe('F');
  });

  test('does not invent gender, shirt size, or war era when the applicant left them blank', () => {
    const payload = prepareReviewApplicationPayload(
      {
        _id: 'review-app-blank',
        _rev: '1-blank',
        type: 'VeteranApp',
        name: { first: 'Casey', last: 'Quinn' },
        gender: '',
        shirt: { size: '' },
        vet_type: '',
      },
      {
        gender: '',
        shirt: { size: '' },
        vet_type: '',
      }
    );

    expect(['', undefined]).toContain(payload.gender);
    expect(['', undefined]).toContain(payload.shirt?.size);
    expect(['', undefined]).toContain(payload.vet_type);
    expect(payload.gender).not.toBe('M');
    expect(payload.shirt?.size).not.toBe('None');
    expect(payload.vet_type).not.toBe('WWII');
  });
});
