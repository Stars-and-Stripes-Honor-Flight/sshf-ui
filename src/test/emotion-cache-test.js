/**
 * Test stand-in for `@emotion/cache`.
 *
 * Emotion leaves every inserted rule in `document.head` for the life of the
 * Jest worker. Flight-details suites render thousands of rules per test, and
 * later tests walk that whole CSSOM, so each test got slower than the last.
 * This wrapper remembers every cache and flushes it between tests.
 *
 * Speedy insertion (insertRule) is left off. jsdom does not put those sheets
 * on `document.styleSheets`, and layout tests read rules from there.
 */
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const actualPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../node_modules/@emotion/cache/dist/emotion-cache.cjs.js'
);
const actual = require(actualPath);
const createCache = actual.default;

/** @type {Set<import('@emotion/cache').EmotionCache>} */
const emotionCaches = new Set();

export function resetEmotionCaches() {
  for (const cache of emotionCaches) {
    cache.sheet.flush();
    for (const key of Object.keys(cache.inserted)) {
      delete cache.inserted[key];
    }
  }
}

export default function createTestCache(options = {}) {
  const cache = createCache(options);
  emotionCaches.add(cache);
  return cache;
}
