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
  // Avoid oversubscribing jsdom workers on local multi-core runs; CI overrides via --maxWorkers=2.
  maxWorkers: '50%',
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // DOM render and grid-size helpers live next to their tests. They are not suites.
  testPathIgnorePatterns: [
    'flight-packet-dom-render\\.js',
    'grid-size\\.js',
    'dashboard-fixture\\.js',
    '<rootDir>/e2e/',
  ],
  setupFilesAfterEnv: ['<rootDir>/src/test/jest-setup.js'],
};

export default createJestConfig(config);
