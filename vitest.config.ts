import { resolve } from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared'),
      '@sim': resolve(__dirname, 'src/sim'),
      '@view': resolve(__dirname, 'src/view'),
      '@ui': resolve(__dirname, 'src/ui'),
      '@app': resolve(__dirname, 'src/app'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // The 520-race balance study is separate from the playability contracts.
    exclude: [
      ...configDefaults.exclude,
      ...(process.env.STRIDE_BALANCE_STUDY === '1' ? [] : ['tests/balance-montecarlo.test.ts']),
    ],
    testTimeout: 30000,
  },
});
