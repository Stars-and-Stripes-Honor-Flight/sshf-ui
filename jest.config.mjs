import nextJest from 'next/jest.js';

import nextConfig from './next.config.mjs';

// `next build` inlines next.config env into the client bundle. Jest does not.
// Copy it so tests see the package.json version the browser receives.
for (const [key, value] of Object.entries(nextConfig.env ?? {})) {
  if (!process.env[key]) {
    process.env[key] = value;
  }
}

const createJestConfig = nextJest({
  dir: './',
});

/** @type {import('jest').Config} */
const config = {
  clearMocks: true,
  // Avoid oversubscribing jsdom workers on local multi-core runs; CI overrides via --maxWorkers=3.
  maxWorkers: '50%',
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Flush Emotion between tests. See src/test/emotion-cache-test.js.
    '^@emotion/cache$': '<rootDir>/src/test/emotion-cache-test.js',
    // Load individual Phosphor SSR .mjs icons instead of the 4.96 MB CJS barrel.
    '^@phosphor-icons/react/dist/ssr/([^/]+)$': '<rootDir>/node_modules/@phosphor-icons/react/dist/ssr/$1.mjs',
  },
  cacheDirectory: '<rootDir>/.jest-cache',
  testSequencer: '<rootDir>/src/test/duration-shard-sequencer.js',
  // DOM render and grid-size helpers live next to their tests. They are not suites.
  testPathIgnorePatterns: [
    'flight-packet-dom-render\\.js',
    'grid-size\\.js',
    'dashboard-fixture\\.js',
    '<rootDir>/e2e/',
  ],
  setupFilesAfterEnv: ['<rootDir>/src/test/jest-setup.js'],
  collectCoverageFrom: [
    'src/**/*.{js,jsx,mjs}',
    '!src/**/__tests__/**',
    '!src/test/**',
    '!src/**/*.test.{js,jsx}',
  ],
  coverageReporters: ['text-summary', 'text'],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 78,
      lines: 80,
      statements: 80,
    },
    './src/lib/': {
      branches: 72,
      functions: 75,
      lines: 78,
      statements: 78,
    },
  },
};

const nextJestConfig = createJestConfig(config);

export default async () => {
  const resolved = await nextJestConfig();
  resolved.transformIgnorePatterns = (resolved.transformIgnorePatterns || []).map((pattern) => {
    if (pattern.startsWith('/node_modules/(?!.pnpm)')) {
      return pattern.replace('geist|', 'geist|@phosphor-icons/react/dist|');
    }
    if (pattern.startsWith('/node_modules[\\\\/]\\.pnpm')) {
      return pattern.replace('geist|', 'geist|@phosphor-icons\\+react|');
    }
    return pattern;
  });
  return resolved;
};
