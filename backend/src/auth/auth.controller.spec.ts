import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/**
 * Tests the httpOnly cookie surface of AuthController — the part introduced by
 * the httpOnly refactor that the service-level specs do not cover:
 *  - login sets both httpOnly cookies with correct options
 *  - refresh reads refreshToken from cookie FIRST, then body fallback
 *  - logout clears both cookies with matching path
 *  - secure flag follows NODE_ENV
 */
describe('AuthController (httpOnly cookies)', () => {
  let controller: AuthController;
  let authService: {
    login: jest.Mock;
    refreshTokenFromBody: jest.Mock;
    logout: jest.Mock;
    changePassword: jest.Mock;
    getProfile: jest.Mock;
  };

  const tokens = { accessToken: 'access-tok', refreshToken: 'refresh-tok' };
  const userResult = {
    user: { id: 'u1', email: 'test@example.com' },
    tokens,
  };

  // Builds a mock Express Response that records cookie / clearCookie calls.
  function mockResponse() {
    const cookies: Array<{ name: string; value: string; options: any }> = [];
    const cleared: Array<{ name: string; options: any }> = [];
    const res = {
      cookie: jest.fn((name: string, value: string, options: any) => {
        cookies.push({ name, value, options });
        return res;
      }),
      clearCookie: jest.fn((name: string, options: any) => {
        cleared.push({ name, options });
        return res;
      }),
    } as unknown as Response;
    return { res, cookies, cleared };
  }

  function mockRequest(overrides: Partial<Request> = {}): Request {
    return {
      ip: '127.0.0.1',
      socket: { remoteAddress: '127.0.0.1' } as any,
      headers: { 'user-agent': 'jest' },
      cookies: {},
      body: {},
      ...overrides,
    } as unknown as Request;
  }

  async function buildController(nodeEnv: string) {
    authService = {
      login: jest.fn().mockResolvedValue(userResult),
      refreshTokenFromBody: jest.fn().mockResolvedValue({ tokens }),
      logout: jest.fn().mockResolvedValue({ message: 'Logged out successfully' }),
      changePassword: jest.fn(),
      getProfile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        {
          provide: ConfigService,
          useValue: { get: jest.fn(() => nodeEnv) },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  }

  describe('development environment (secure: false)', () => {
    beforeEach(async () => {
      await buildController('development');
    });

    it('login sets accessToken and refreshToken httpOnly cookies', async () => {
      const { res, cookies } = mockResponse();
      const req = mockRequest();

      const result = await controller.login(
        { email: 'test@example.com', password: 'Password123' },
        req,
        res,
      );

      expect(result).toBe(userResult);
      expect(authService.login).toHaveBeenCalled();

      const access = cookies.find((c) => c.name === 'accessToken');
      const refresh = cookies.find((c) => c.name === 'refreshToken');

      expect(access).toBeDefined();
      expect(access!.value).toBe('access-tok');
      expect(access!.options).toMatchObject({
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/',
        maxAge: 15 * 60 * 1000,
      });

      expect(refresh).toBeDefined();
      expect(refresh!.value).toBe('refresh-tok');
      expect(refresh!.options).toMatchObject({
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
    });

    it('refresh reads refreshToken from COOKIE first (httpOnly flow)', async () => {
      const { res } = mockResponse();
      const req = mockRequest({
        cookies: { refreshToken: 'cookie-refresh' } as any,
      });

      await controller.refreshToken({ refreshToken: 'body-refresh' }, req, res);

      // Cookie value must win over body value
      expect(authService.refreshTokenFromBody).toHaveBeenCalledWith('cookie-refresh');
    });

    it('refresh falls back to body when no cookie present (Swagger/Postman)', async () => {
      const { res } = mockResponse();
      const req = mockRequest({ cookies: {} as any });

      await controller.refreshToken({ refreshToken: 'body-refresh' }, req, res);

      expect(authService.refreshTokenFromBody).toHaveBeenCalledWith('body-refresh');
    });

    it('refresh re-sets cookies when new tokens are returned', async () => {
      const { res, cookies } = mockResponse();
      const req = mockRequest({ cookies: { refreshToken: 'cookie-refresh' } as any });

      await controller.refreshToken({ refreshToken: '' }, req, res);

      expect(cookies.find((c) => c.name === 'accessToken')).toBeDefined();
      expect(cookies.find((c) => c.name === 'refreshToken')).toBeDefined();
    });

    it('refresh does NOT set cookies when service returns no tokens', async () => {
      authService.refreshTokenFromBody.mockResolvedValueOnce({ tokens: null });
      const { res, cookies } = mockResponse();
      const req = mockRequest({ cookies: { refreshToken: 'cookie-refresh' } as any });

      await controller.refreshToken({ refreshToken: '' }, req, res);

      expect(cookies).toHaveLength(0);
    });

    it('logout clears both cookies with matching path', async () => {
      const { res, cleared } = mockResponse();
      const req = mockRequest();

      const result = await controller.logout('u1', req, res);

      expect(result).toEqual({ message: 'Logged out successfully' });
      expect(authService.logout).toHaveBeenCalledWith('u1', '127.0.0.1', 'jest');

      const accessCleared = cleared.find((c) => c.name === 'accessToken');
      const refreshCleared = cleared.find((c) => c.name === 'refreshToken');

      expect(accessCleared).toBeDefined();
      expect(accessCleared!.options).toMatchObject({ httpOnly: true, path: '/', sameSite: 'lax' });
      expect(refreshCleared).toBeDefined();
      expect(refreshCleared!.options).toMatchObject({ httpOnly: true, path: '/', sameSite: 'lax' });
    });
  });

  describe('production environment (secure: true)', () => {
    beforeEach(async () => {
      await buildController('production');
    });

    it('login sets cookies with secure: true', async () => {
      const { res, cookies } = mockResponse();
      const req = mockRequest();

      await controller.login(
        { email: 'test@example.com', password: 'Password123' },
        req,
        res,
      );

      expect(cookies.find((c) => c.name === 'accessToken')!.options.secure).toBe(true);
      expect(cookies.find((c) => c.name === 'refreshToken')!.options.secure).toBe(true);
    });

    it('logout clears cookies with secure: true', async () => {
      const { res, cleared } = mockResponse();
      const req = mockRequest();

      await controller.logout('u1', req, res);

      expect(cleared.find((c) => c.name === 'accessToken')!.options.secure).toBe(true);
      expect(cleared.find((c) => c.name === 'refreshToken')!.options.secure).toBe(true);
    });
  });
});
