import { logger } from '@/lib/default-logger';
import { logRedactedError, redactErrorForLog } from '@/lib/log-redaction';

jest.mock('@/lib/default-logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

function serializeLogged(calls) {
  return JSON.stringify(calls, (_key, value) => {
    if (value instanceof Error) {
      return { name: value.name, message: value.message, stack: value.stack, digest: value.digest };
    }
    return value;
  });
}

describe('log redaction (#469)', () => {
  test('keeps a known error type and a validated digest', () => {
    const error = new TypeError('roster exploded with Casey Quinn details');
    error.digest = 'abc123XYZ_-';

    expect(redactErrorForLog(error)).toEqual({ type: 'TypeError', digest: 'abc123XYZ_-' });
  });

  test('drops an unknown error name, an invalid digest, the message, and the stack', () => {
    const error = new Error('roster exploded with Casey Quinn details');
    error.name = 'CaseyQuinnError';
    error.digest = 'digest with Casey Quinn';

    expect(redactErrorForLog(error)).toEqual({ type: 'Error' });
    expect(JSON.stringify(redactErrorForLog(error))).not.toContain('Casey Quinn');
    expect(JSON.stringify(redactErrorForLog(error))).not.toContain('roster exploded');
    expect(redactErrorForLog(error)).not.toHaveProperty('message');
    expect(redactErrorForLog(error)).not.toHaveProperty('stack');
  });

  test('logs a fixed label plus allowlisted metadata only', () => {
    const error = new Error('roster exploded with Casey Quinn details');
    error.digest = 'safeDigest1';
    error.stack = 'Error: roster exploded with Casey Quinn details\n    at FlightRosterSection';

    logRedactedError('Route render error', error);

    expect(logger.error).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith('Route render error', {
      type: 'Error',
      digest: 'safeDigest1',
    });
    const logged = serializeLogged(logger.error.mock.calls);
    expect(logged).not.toContain('Casey Quinn');
    expect(logged).not.toContain('roster exploded');
    expect(logged).not.toContain('FlightRosterSection');
  });
});
