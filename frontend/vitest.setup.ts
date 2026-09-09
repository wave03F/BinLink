import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

/**
 * Global test setup.
 *
 * - jest-dom matchers (toBeInTheDocument, etc.) for future component tests.
 * - cleanup(): unmount React trees rendered via RTL after each test.
 * - localStorage.clear(): critical for Zustand `persist` isolation — the auth
 *   store persists to key "auth-storage"; without clearing, state leaks across
 *   tests through jsdom's localStorage.
 */
beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});
