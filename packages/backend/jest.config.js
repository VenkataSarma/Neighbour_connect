/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  // Secrets are validated at import time, so they must exist before any module
  // under test is evaluated.
  setupFiles: ['<rootDir>/src/test/setupEnv.ts'],
  clearMocks: true,
  collectCoverageFrom: [
    'src/utils/**/*.ts',
    'src/middleware/auth.ts',
    'src/controllers/admin.controller.ts',
    'src/controllers/category.controller.ts',
    'src/controllers/report.controller.ts',
    '!src/**/__tests__/**',
  ],
};
