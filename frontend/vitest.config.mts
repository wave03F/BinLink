import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

/**
 * Vitest config for the Next.js 15 frontend.
 *
 * - tsconfigPaths(): resolves the `@/*` -> ./src/* alias straight from tsconfig.json
 *   (single source of truth, no duplicated moduleNameMapper).
 * - react(): enables JSX/TSX transform for future component tests.
 * - environment 'jsdom': DOM globals (localStorage, window) for hooks/store tests.
 * - globals true: describe/it/expect available without imports, so the existing
 *   Jest-style specs (quotation.test.ts) run unchanged.
 */
export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    clearMocks: true, // reset mock.calls between tests
    restoreMocks: true, // restore spies to original impl between tests
    css: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
});
