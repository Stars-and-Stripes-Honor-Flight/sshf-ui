import { flightCreateFormSchema } from '@/schemas/flight-create-form';

const RAW_TYPE_ERROR = /expected number, received string/i;

describe('flightCreateFormSchema capacity (#370)', () => {
  const base = {
    name: 'Demo Flight',
    flight_date: '2027-06-15',
  };

  test.each([
    ['1', 1],
    ['150', 150],
    ['1000', 1000],
  ])('coerces capacity "%s" to number %s', (typed, expected) => {
    const result = flightCreateFormSchema.safeParse({ ...base, capacity: typed });
    expect(result.success).toBe(true);
    expect(result.data.capacity).toBe(expected);
    expect(typeof result.data.capacity).toBe('number');
  });

  test('empty capacity returns a required message', () => {
    const result = flightCreateFormSchema.safeParse({ ...base, capacity: '' });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toMatch(/capacity is required/i);
    expect(String(result.error.message)).not.toMatch(RAW_TYPE_ERROR);
  });

  test.each([
    ['0', 'Capacity must be at least 1'],
    ['-1', 'Capacity must be at least 1'],
    ['1001', 'Capacity cannot exceed 1000'],
    ['1.5', 'Capacity must be a whole number'],
  ])('capacity %s shows "%s"', (typed, message) => {
    const result = flightCreateFormSchema.safeParse({ ...base, capacity: typed });
    expect(result.success).toBe(false);
    expect(result.error.issues.some((issue) => issue.message === message)).toBe(true);
    expect(String(result.error.message)).not.toMatch(RAW_TYPE_ERROR);
  });
});