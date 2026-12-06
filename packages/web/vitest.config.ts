import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // These are pure logic tests; keeping the node environment avoids needing
    // jsdom while still exercising the real client helpers.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
