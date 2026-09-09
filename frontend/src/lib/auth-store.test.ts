import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import { useAuthStore, type User } from './auth-store';

// Mock the axios instance used by the store. The factory returns an object with
// a `post` spy; the store imports the default export, so we mock that shape.
vi.mock('./api', () => ({
  default: {
    post: vi.fn(),
  },
}));

// Import the mocked module to drive/assert calls.
import api from './api';
const mockedPost = (api as unknown as { post: Mock }).post;

const buildUser = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  status: 'ACTIVE',
  roles: ['SALES'],
  permissions: ['customers:read', 'customers:create'],
  ...overrides,
});

// Reset store to a clean initial state before each test so persisted/prior
// state never leaks. localStorage is cleared globally in vitest.setup.ts.
beforeEach(() => {
  useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
});

describe('useAuthStore', () => {
  describe('login', () => {
    it('success: sets user + isAuthenticated from response.data.data', async () => {
      const user = buildUser();
      mockedPost.mockResolvedValueOnce({ data: { data: { user } } });

      await useAuthStore.getState().login('test@example.com', 'Password123');

      const state = useAuthStore.getState();
      expect(mockedPost).toHaveBeenCalledWith('/auth/login', {
        email: 'test@example.com',
        password: 'Password123',
      });
      expect(state.user).toEqual(user);
      expect(state.isAuthenticated).toBe(true);
      expect(state.isLoading).toBe(false);
    });

    it('success: falls back to response.data when no nested .data', async () => {
      const user = buildUser({ id: 'u2', email: 'flat@example.com' });
      // response.data.data is undefined -> store uses response.data
      mockedPost.mockResolvedValueOnce({ data: { user } });

      await useAuthStore.getState().login('flat@example.com', 'pw');

      expect(useAuthStore.getState().user).toEqual(user);
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
    });

    it('failure: rethrows, resets isLoading, leaves user null/unauthenticated', async () => {
      const err = new Error('401 Unauthorized');
      mockedPost.mockRejectedValueOnce(err);

      await expect(
        useAuthStore.getState().login('bad@example.com', 'wrong'),
      ).rejects.toThrow('401 Unauthorized');

      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('logout', () => {
    it('clears user + isAuthenticated on success', async () => {
      useAuthStore.setState({ user: buildUser(), isAuthenticated: true });
      mockedPost.mockResolvedValueOnce({ data: {} });

      await useAuthStore.getState().logout();

      expect(mockedPost).toHaveBeenCalledWith('/auth/logout');
      expect(useAuthStore.getState().user).toBeNull();
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });

    it('still clears state even when logout API rejects', async () => {
      useAuthStore.setState({ user: buildUser(), isAuthenticated: true });
      mockedPost.mockRejectedValueOnce(new Error('network down'));

      // Should NOT throw — error is swallowed, state cleared in finally
      await expect(useAuthStore.getState().logout()).resolves.toBeUndefined();

      expect(useAuthStore.getState().user).toBeNull();
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });
  });

  describe('hasRole', () => {
    it('returns true when user has the role', () => {
      useAuthStore.setState({ user: buildUser({ roles: ['ADMIN', 'SALES'] }) });
      expect(useAuthStore.getState().hasRole('ADMIN')).toBe(true);
    });

    it('returns false when user lacks the role', () => {
      useAuthStore.setState({ user: buildUser({ roles: ['SALES'] }) });
      expect(useAuthStore.getState().hasRole('ADMIN')).toBe(false);
    });

    it('returns false when no user is set', () => {
      expect(useAuthStore.getState().hasRole('ADMIN')).toBe(false);
    });
  });

  describe('hasPermission', () => {
    it('returns true when user has the permission', () => {
      useAuthStore.setState({ user: buildUser({ permissions: ['deals:read'] }) });
      expect(useAuthStore.getState().hasPermission('deals:read')).toBe(true);
    });

    it('returns false when user lacks the permission', () => {
      useAuthStore.setState({ user: buildUser({ permissions: ['deals:read'] }) });
      expect(useAuthStore.getState().hasPermission('deals:delete')).toBe(false);
    });

    it('returns false when no user is set', () => {
      expect(useAuthStore.getState().hasPermission('deals:read')).toBe(false);
    });
  });

  describe('persist state isolation', () => {
    // These two tests prove no leak across tests via localStorage. If isolation
    // were broken, the second test would see the first test's persisted user.
    it('persists user to localStorage under "auth-storage"', () => {
      useAuthStore.setState({ user: buildUser({ id: 'persist-me' }), isAuthenticated: true });

      const raw = localStorage.getItem('auth-storage');
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw as string);
      // partialize persists only user + isAuthenticated
      expect(parsed.state.user.id).toBe('persist-me');
      expect(parsed.state.isAuthenticated).toBe(true);
      // isLoading must NOT be persisted
      expect(parsed.state.isLoading).toBeUndefined();
    });

    it('starts clean — no leaked user from the previous test', () => {
      // beforeEach reset wipes in-memory state. NOTE: Zustand's persist middleware
      // re-writes localStorage on that reset setState, so the "auth-storage" key
      // exists but holds null state — it must NOT contain the previous test's user.
      expect(useAuthStore.getState().user).toBeNull();
      expect(useAuthStore.getState().isAuthenticated).toBe(false);

      const raw = localStorage.getItem('auth-storage');
      if (raw) {
        const parsed = JSON.parse(raw);
        expect(parsed.state.user).toBeNull();
        expect(parsed.state.isAuthenticated).toBe(false);
      }
    });
  });
});
