import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';

/**
 * Tests the axios response interceptor in src/lib/api.ts.
 *
 * MOCKING STRATEGY:
 * We mock the `axios` module so that `axios.create()` returns a *callable* mock
 * instance (needed because api.ts retries via `api(originalRequest)`), which also
 * exposes `.post`, `.get`, and `.interceptors.response.use`. The interceptor's
 * rejection handler is captured when api.ts registers it at import time; each
 * test invokes that handler directly with a fabricated error object. This keeps
 * the test focused on interceptor *logic* (401 -> refresh -> retry, _retry guard,
 * redirect on refresh failure) without a real network layer or MSW.
 */

// The mock axios instance + handler capture must live inside vi.hoisted() because
// vi.mock is hoisted above top-level code, AND `import` statements are hoisted
// above regular statements. If we set up the capture as a normal statement it
// would run AFTER `import '@/lib/api'`, too late to catch the use() call.
const { instance, handlers } = vi.hoisted(() => {
  const captured: { onFulfilled?: any; onRejected?: any } = {};
  const inst: any = vi.fn(); // callable: api(originalRequest) -> retry
  inst.post = vi.fn();
  inst.get = vi.fn();
  inst.interceptors = {
    response: {
      use: vi.fn((fulfilled: any, rejected: any) => {
        captured.onFulfilled = fulfilled;
        captured.onRejected = rejected;
      }),
    },
  };
  return { instance: inst, handlers: captured };
});

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => instance),
  },
}));

// Importing api.ts triggers axios.create() + interceptors.response.use(),
// populating `handlers` (captured inside the hoisted factory).
import '@/lib/api';

const onFulfilled = (res: any) => handlers.onFulfilled(res);
const onRejected = (err: any): Promise<any> => handlers.onRejected(err);

const postMock = instance.post as Mock;
const retryMock = instance as unknown as Mock;

// Helper to build an axios-like error with a given status + config.
function makeError(status: number | undefined, config: any = {}) {
  return {
    config,
    response: status === undefined ? undefined : { status },
  };
}

describe('api response interceptor', () => {
  beforeEach(() => {
    postMock.mockReset();
    retryMock.mockReset();
    // jsdom's window.location is read-only; redefine it as a writable plain object
    // so api.ts's `window.location.href = '/login'` works and is assertable.
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: { href: '' },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes through successful responses unchanged', () => {
    const res = { data: { ok: true } };
    expect(onFulfilled(res)).toBe(res);
  });

  it('401 -> calls /auth/refresh then retries the original request', async () => {
    const originalRequest = { url: '/customers', method: 'get' };
    postMock.mockResolvedValueOnce({ data: {} }); // refresh succeeds
    retryMock.mockResolvedValueOnce({ data: { retried: true } }); // retry result

    const result = await onRejected(makeError(401, originalRequest));

    // refresh was called once with the refresh endpoint
    expect(postMock).toHaveBeenCalledWith('/auth/refresh', {});
    // _retry flag was set to prevent loops
    expect(originalRequest).toHaveProperty('_retry', true);
    // original request retried via the instance, returning its result
    expect(retryMock).toHaveBeenCalledWith(originalRequest);
    expect(result).toEqual({ data: { retried: true } });
  });

  it('does NOT retry again when _retry is already true (guard)', async () => {
    const originalRequest = { url: '/customers', _retry: true };
    const err = makeError(401, originalRequest);

    // Guard short-circuits: rejects with the original error, no refresh/retry.
    await expect(onRejected(err)).rejects.toBe(err);
    expect(postMock).not.toHaveBeenCalled();
    expect(retryMock).not.toHaveBeenCalled();
  });

  it('refresh failure -> redirects to /login and still rejects with original error', async () => {
    const originalRequest = { url: '/customers' };
    const originalError = makeError(401, originalRequest);
    postMock.mockRejectedValueOnce(new Error('refresh 401')); // refresh fails

    // api.ts's catch block redirects but does NOT return, so control falls through
    // to `return Promise.reject(error)` — the interceptor rejects with the ORIGINAL
    // error, not undefined.
    await expect(onRejected(originalError)).rejects.toBe(originalError);

    expect(postMock).toHaveBeenCalledWith('/auth/refresh', {});
    expect(retryMock).not.toHaveBeenCalled();
    expect(window.location.href).toBe('/login');
  });

  it('non-401 errors pass through (reject) without touching refresh', async () => {
    const originalRequest = { url: '/customers' };
    const err = makeError(500, originalRequest);

    await expect(onRejected(err)).rejects.toBe(err);
    expect(postMock).not.toHaveBeenCalled();
    expect(retryMock).not.toHaveBeenCalled();
  });

  it('error without a response (network error) passes through', async () => {
    const err = makeError(undefined, { url: '/x' });
    await expect(onRejected(err)).rejects.toBe(err);
    expect(postMock).not.toHaveBeenCalled();
  });

  /**
   * A1 CHARACTERIZATION TEST (documents current behavior, no source change).
   *
   * The interceptor is bound to the SAME `api` instance used to call
   * `/auth/refresh`. The refresh request `api.post('/auth/refresh', {})` has no
   * `_retry` flag and no `url` distinction inside the interceptor. This test
   * pins the CURRENT behavior: when the *original* request 401s and refresh
   * SUCCEEDS, only one refresh call is made (no recursion in the happy path),
   * because api.post is the mocked instance.post — it does NOT re-enter the
   * rejection handler here.
   *
   * The latent risk (documented, not fixed): if `/auth/refresh` itself returned
   * 401 in production, that rejection would propagate to this same interceptor.
   * Since the refresh call uses `.post` (mocked separately from the retry path),
   * and its config has no `_retry`, a real 401 on refresh could trigger another
   * refresh attempt -> potential loop. That is only reachable with a real axios
   * instance where .post errors also flow through the response interceptor.
   */
  it('[characterization] happy path makes exactly ONE refresh call (no recursion)', async () => {
    const originalRequest = { url: '/deals' };
    postMock.mockResolvedValueOnce({ data: {} });
    retryMock.mockResolvedValueOnce({ data: 'ok' });

    await onRejected(makeError(401, originalRequest));

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith('/auth/refresh', {});
  });
});
