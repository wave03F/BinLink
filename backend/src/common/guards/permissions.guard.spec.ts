import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new PermissionsGuard(reflector);
  });

  function createMockContext(user: any): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as any;
  }

  it('should allow when no permissions required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const ctx = createMockContext({ permissions: ['customers:read'] });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should allow when user has required permission', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['customers:create']);
    const ctx = createMockContext({ permissions: ['customers:create', 'customers:read'] });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should deny when user lacks permission', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['customers:delete']);
    const ctx = createMockContext({ permissions: ['customers:read'] });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should deny when user has no permissions', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['customers:create']);
    const ctx = createMockContext({ permissions: [] });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
