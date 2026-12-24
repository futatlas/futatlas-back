import { AuthenticateLocalUseCase } from '@modules/iam/application/use-cases/authenticate-local.use-case.js';
import { RefreshSessionUseCase } from '@modules/iam/application/use-cases/refresh-session.use-case.js';
import { RegisterLocalUseCase } from '@modules/iam/application/use-cases/register-local.use-case.js';
import { RevokeSessionUseCase } from '@modules/iam/application/use-cases/revoke-session.use-case.js';
import type { RefreshTokensRepository } from '@modules/iam/domain/repositories/refresh-tokens.repository.js';
import type { UsersRepository } from '@modules/iam/domain/repositories/users.repository.js';
import { AuthSessionService } from '@modules/iam/domain/services/auth-session.service.js';
import type { PasswordHasher } from '@modules/iam/domain/services/password-hasher.js';
import type { TokenService } from '@modules/iam/domain/services/token.service.js';
import {
  PASSWORD_HASHER,
  REFRESH_TOKENS_REPOSITORY,
  TOKEN_SERVICE,
  USERS_REPOSITORY,
} from '@modules/iam/iam.tokens.js';
import { PrismaRefreshTokensRepository } from '@modules/iam/infra/database/repositories/prisma-refresh-tokens.repository.js';
import { PrismaUsersRepository } from '@modules/iam/infra/database/repositories/prisma-users.repository.js';
import { JwtTokenService } from '@modules/iam/infra/security/jwt-token.service.js';
import { ScryptPasswordHasher } from '@modules/iam/infra/security/scrypt-password-hasher.js';
import { JwtAuthGuard } from '@modules/iam/presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from '@modules/iam/presentation/guards/roles.guard.js';
import { AuthCookieHelper } from '@modules/iam/presentation/helpers/auth-cookie.helper.js';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '@shared/config/env.schema.js';
import { RegisterLocalController } from './presentation/controllers/register-local.controller.js';
import { AuthenticateLocalController } from './presentation/controllers/authenticate-local.controller.js';
import { RefreshSessionController } from './presentation/controllers/refresh-session.controller.js';
import { RevokeSessionController } from './presentation/controllers/revoke-session.controller.js';
import { AuthSessionResponseHelper } from './presentation/helpers/auth-session-response.helper.js';

@Module({
  controllers: [
    RegisterLocalController,
    AuthenticateLocalController,
    RefreshSessionController,
    RevokeSessionController,
  ],
  providers: [
    {
      provide: USERS_REPOSITORY,
      useClass: PrismaUsersRepository,
    },
    {
      provide: REFRESH_TOKENS_REPOSITORY,
      useClass: PrismaRefreshTokensRepository,
    },
    {
      provide: PASSWORD_HASHER,
      useClass: ScryptPasswordHasher,
    },
    {
      provide: TOKEN_SERVICE,
      inject: [ConfigService],
      useFactory: (configService: ConfigService<Env, true>) =>
        new JwtTokenService({
          jwtSecret: configService.get('JWT_SECRET', { infer: true }),
          accessTokenTtlSeconds: configService.get('JWT_ACCESS_TTL_SECONDS', { infer: true }),
          refreshTokenTtlDays: configService.get('JWT_REFRESH_TTL_DAYS', { infer: true }),
        }),
    },
    {
      provide: AuthCookieHelper,
      inject: [ConfigService],
      useFactory: (configService: ConfigService<Env, true>) =>
        new AuthCookieHelper(configService.get('NODE_ENV', { infer: true }) === 'production'),
    },
    {
      provide: AuthSessionService,
      inject: [REFRESH_TOKENS_REPOSITORY, TOKEN_SERVICE],
      useFactory: (refreshTokensRepository: RefreshTokensRepository, tokenService: TokenService) =>
        new AuthSessionService(refreshTokensRepository, tokenService),
    },
    {
      provide: RegisterLocalUseCase,
      inject: [USERS_REPOSITORY, PASSWORD_HASHER, AuthSessionService],
      useFactory: (
        usersRepository: UsersRepository,
        passwordHasher: PasswordHasher,
        authSessionService: AuthSessionService,
      ) => new RegisterLocalUseCase(usersRepository, passwordHasher, authSessionService),
    },
    {
      provide: AuthenticateLocalUseCase,
      inject: [USERS_REPOSITORY, PASSWORD_HASHER, AuthSessionService],
      useFactory: (
        usersRepository: UsersRepository,
        passwordHasher: PasswordHasher,
        authSessionService: AuthSessionService,
      ) => new AuthenticateLocalUseCase(usersRepository, passwordHasher, authSessionService),
    },
    {
      provide: RefreshSessionUseCase,
      inject: [USERS_REPOSITORY, REFRESH_TOKENS_REPOSITORY, TOKEN_SERVICE, AuthSessionService],
      useFactory: (
        usersRepository: UsersRepository,
        refreshTokensRepository: RefreshTokensRepository,
        tokenService: TokenService,
        authSessionService: AuthSessionService,
      ) =>
        new RefreshSessionUseCase(
          usersRepository,
          refreshTokensRepository,
          tokenService,
          authSessionService,
        ),
    },
    {
      provide: RevokeSessionUseCase,
      inject: [REFRESH_TOKENS_REPOSITORY, TOKEN_SERVICE],
      useFactory: (refreshTokensRepository: RefreshTokensRepository, tokenService: TokenService) =>
        new RevokeSessionUseCase(refreshTokensRepository, tokenService),
    },
    AuthSessionResponseHelper,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [TOKEN_SERVICE, JwtAuthGuard, RolesGuard],
})
export class IamModule {}
