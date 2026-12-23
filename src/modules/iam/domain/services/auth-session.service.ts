import type { UniqueEntityID } from '@shared/kernel/unique-entity-id.js';
import { RefreshToken } from '../entities/refresh-token.entity.js';
import type { User } from '../entities/user.entity.js';
import type { RefreshTokensRepository } from '../repositories/refresh-tokens.repository.js';
import type {
  GeneratedRefreshToken,
  SignedAccessToken,
  TokenService,
} from './token.service.port.js';

export interface AuthSessionResult {
  readonly accessToken: string;
  readonly expiresInSeconds: number;
  readonly refreshToken: string;
  readonly refreshTokenExpiresAt: Date;
  readonly user: User;
}

export interface IssueSessionInput {
  readonly user: User;
  readonly userAgent?: string | null;
  readonly ipAddress?: string | null;
  readonly now?: Date;
}

export interface RotateSessionInput extends IssueSessionInput {
  readonly currentToken: RefreshToken;
}

export interface BuildRefreshTokenParams {
  userId: UniqueEntityID;
  familyId?: UniqueEntityID;
  generatedRefresh: GeneratedRefreshToken;
  userAgent?: string | null;
  ipAddress?: string | null;
}

export class AuthSessionService {
  constructor(
    private readonly refreshTokensRepository: RefreshTokensRepository,
    private readonly tokenService: TokenService,
  ) {}

  async issue(input: IssueSessionInput): Promise<AuthSessionResult> {
    const generatedRefresh = this.generateRefreshToken(input.now);
    const refreshToken = this.buildRefreshToken({
      userId: input.user.id,
      generatedRefresh,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
    });

    await this.refreshTokensRepository.create(refreshToken);

    const access = await this.signAccessToken(input.user);
    return this.buildSessionResult(input.user, access, generatedRefresh);
  }

  async rotate(input: RotateSessionInput): Promise<AuthSessionResult> {
    const generatedRefresh = this.generateRefreshToken(input.now);
    const nextToken = this.buildRefreshToken({
      userId: input.user.id,
      familyId: input.currentToken.familyId,
      generatedRefresh,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
    });

    input.currentToken.markReplacedBy(nextToken.id, input.now);
    await this.refreshTokensRepository.rotate(input.currentToken, nextToken);

    const access = await this.signAccessToken(input.user);
    return this.buildSessionResult(input.user, access, generatedRefresh);
  }

  private generateRefreshToken(now: Date = new Date()): GeneratedRefreshToken {
    return this.tokenService.generateRefreshToken(now);
  }

  private signAccessToken(user: User): Promise<SignedAccessToken> {
    return this.tokenService.signAccessToken({
      sub: user.id.toString(),
      email: user.email.toString(),
      role: user.role,
    });
  }

  private buildRefreshToken(params: BuildRefreshTokenParams): RefreshToken {
    return RefreshToken.create({
      userId: params.userId,
      familyId: params.familyId,
      tokenHash: params.generatedRefresh.tokenHash,
      expiresAt: params.generatedRefresh.expiresAt,
      userAgent: params.userAgent,
      ipAddress: params.ipAddress,
    });
  }

  private buildSessionResult(
    user: User,
    access: SignedAccessToken,
    generatedRefresh: GeneratedRefreshToken,
  ): AuthSessionResult {
    return {
      accessToken: access.token,
      expiresInSeconds: access.expiresInSeconds,
      refreshToken: generatedRefresh.rawToken,
      refreshTokenExpiresAt: generatedRefresh.expiresAt,
      user,
    };
  }
}
