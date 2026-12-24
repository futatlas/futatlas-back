import type { UserRole } from '@futatlas/libs/contracts';
import type { AuthenticatedHttpRequest } from '@modules/iam/presentation/decorators/authenticated-user.js';
import { JwtAuthGuard } from '@modules/iam/presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from '@modules/iam/presentation/guards/roles.guard.js';
import { type ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { FakeTokenService } from '@test/fakes/iam/services/fake-token.service.js';

function createMockExecutionContext(
  httpRequest: Partial<AuthenticatedHttpRequest>,
): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => httpRequest,
    }),
    getHandler: () => () => undefined,
    // eslint-disable-next-line @typescript-eslint/no-extraneous-class
    getClass: () => class MockController {},
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  let tokenService: FakeTokenService;
  let jwtAuthGuard: JwtAuthGuard;

  beforeEach(() => {
    tokenService = new FakeTokenService();
    jwtAuthGuard = new JwtAuthGuard(tokenService);
  });

  it('attaches authenticatedUser to the request when bearer token is valid', async () => {
    const signedToken = await tokenService.signAccessToken({
      sub: '550e8400-e29b-41d4-a716-446655440000',
      email: 'admin@futatlas.dev',
      role: 'ADMIN',
    });
    const httpRequest: Partial<AuthenticatedHttpRequest> = {
      headers: { authorization: `Bearer ${signedToken.token}` },
    };

    const isAllowed = await jwtAuthGuard.canActivate(createMockExecutionContext(httpRequest));

    expect(isAllowed).toBe(true);
    expect(httpRequest.authenticatedUser).toEqual({
      userId: '550e8400-e29b-41d4-a716-446655440000',
      email: 'admin@futatlas.dev',
      role: 'ADMIN',
    });
  });

  it.each([undefined, 'Basic abc', 'Bearer   ', 'Bearer invalid-token'])(
    'throws UnauthorizedException for invalid authorization header "%s"',
    async (authorizationHeader) => {
      const httpRequest: Partial<AuthenticatedHttpRequest> = {
        headers: authorizationHeader ? { authorization: authorizationHeader } : {},
      };

      await expect(
        jwtAuthGuard.canActivate(createMockExecutionContext(httpRequest)),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    },
  );
});

describe('RolesGuard', () => {
  function createRolesGuard(requiredRoles?: UserRole[]): RolesGuard {
    const mockReflector = {
      getAllAndOverride: () => requiredRoles,
    } as unknown as Reflector;

    return new RolesGuard(mockReflector);
  }

  it('allows access when no roles metadata is required', () => {
    const rolesGuard = createRolesGuard(undefined);
    const executionContext = createMockExecutionContext({});

    expect(rolesGuard.canActivate(executionContext)).toBe(true);
  });

  it('allows access when authenticatedUser holds one of the required roles', () => {
    const rolesGuard = createRolesGuard(['ADMIN', 'EDITOR']);
    const executionContext = createMockExecutionContext({
      authenticatedUser: {
        userId: '550e8400-e29b-41d4-a716-446655440000',
        email: 'editor@futatlas.dev',
        role: 'EDITOR',
      },
    });

    expect(rolesGuard.canActivate(executionContext)).toBe(true);
  });

  it('throws ForbiddenException when authenticatedUser is missing or lacks the required role', () => {
    const rolesGuard = createRolesGuard(['ADMIN']);

    expect(() => rolesGuard.canActivate(createMockExecutionContext({}))).toThrow(
      ForbiddenException,
    );
    expect(() =>
      rolesGuard.canActivate(
        createMockExecutionContext({
          authenticatedUser: {
            userId: '550e8400-e29b-41d4-a716-446655440000',
            email: 'user@futatlas.dev',
            role: 'USER',
          },
        }),
      ),
    ).toThrow(ForbiddenException);
  });
});
