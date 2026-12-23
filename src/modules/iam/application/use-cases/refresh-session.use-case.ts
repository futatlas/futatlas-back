import {
  AccountInactiveError,
  InvalidRefreshTokenError,
  RefreshTokenReuseDetectedError,
} from '@modules/iam/domain/errors/iam.errors.js';
import { TokenService } from '@modules/iam/domain/services/token.service.port.js';
import { RefreshTokensRepository } from '@modules/iam/domain/repositories/refresh-tokens.repository.js';
import { UsersRepository } from '@modules/iam/domain/repositories/users.repository.js';
import { left, right, type Either } from '@shared/kernel/either.js';
import type { AuthSessionResult } from './auth-session.result.js';
import { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import type { User } from '@modules/iam/domain/entities/user.entity.js';
import { AuthSessionService } from '@modules/iam/domain/services/auth-session.service.js';

export interface RefreshSessionUseCaseInput {
  readonly rawRefreshToken: string;
  readonly userAgent?: string | null;
  readonly ipAddress?: string | null;
  readonly now?: Date;
}

export type RefreshSessionError =
  InvalidRefreshTokenError | RefreshTokenReuseDetectedError | AccountInactiveError;

export class RefreshSessionUseCase {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly refreshTokensRepository: RefreshTokensRepository,
    private readonly tokenService: TokenService,
    private readonly authSessionService: AuthSessionService,
  ) {}

  async execute(
    input: RefreshSessionUseCaseInput,
  ): Promise<Either<RefreshSessionError, AuthSessionResult>> {
    const now = input.now ?? new Date();

    const tokenResult = await this.resolveValidToken(input.rawRefreshToken, now);
    if (tokenResult.isLeft()) {
      return left(tokenResult.value);
    }

    const storedToken = tokenResult.value;
    const userResult = await this.resolveActiveUser(storedToken, now);
    if (userResult.isLeft()) {
      return left(userResult.value);
    }

    const session = await this.authSessionService.rotate({
      user: userResult.value,
      currentToken: storedToken,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
      now,
    });

    return right(session);
  }

  private async resolveValidToken(
    rawRefreshToken: string,
    now: Date,
  ): Promise<Either<InvalidRefreshTokenError | RefreshTokenReuseDetectedError, RefreshToken>> {
    const raw = rawRefreshToken.trim();
    if (raw.length === 0) {
      return left(new InvalidRefreshTokenError());
    }

    const tokenHash = this.tokenService.hashRefreshToken(raw);
    const storedToken = await this.refreshTokensRepository.findByTokenHash(tokenHash);
    if (!storedToken) {
      return left(new InvalidRefreshTokenError());
    }

    if (storedToken.isReplaced()) {
      await this.refreshTokensRepository.revokeFamily(storedToken.familyId, now);
      return left(new RefreshTokenReuseDetectedError());
    }

    if (!storedToken.isActive(now)) {
      return left(new InvalidRefreshTokenError());
    }

    return right(storedToken);
  }

  private async resolveActiveUser(
    storedToken: RefreshToken,
    now: Date,
  ): Promise<Either<InvalidRefreshTokenError | AccountInactiveError, User>> {
    const user = await this.usersRepository.findById(storedToken.userId);
    if (!user) {
      return left(new InvalidRefreshTokenError());
    }

    if (!user.isActive) {
      await this.refreshTokensRepository.revokeFamily(storedToken.familyId, now);
      return left(new AccountInactiveError());
    }

    return right(user);
  }
}
