import { TokenService } from '@modules/iam/domain/services/token.service.port.js';
import { RefreshTokensRepository } from '@modules/iam/domain/repositories/refresh-tokens.repository.js';
import { right, type Either } from '@shared/kernel/either.js';

export interface RevokeSessionUseCaseInput {
  readonly rawRefreshToken?: string;
  readonly now?: Date;
}

export class RevokeSessionUseCase {
  constructor(
    private readonly refreshTokensRepository: RefreshTokensRepository,
    private readonly tokenService: TokenService,
  ) {}

  async execute(input: RevokeSessionUseCaseInput): Promise<Either<never, void>> {
    const raw = input.rawRefreshToken?.trim();
    if (!raw) {
      return right(undefined);
    }

    const tokenHash = this.tokenService.hashRefreshToken(raw);
    const storedToken = await this.refreshTokensRepository.findByTokenHash(tokenHash);

    if (storedToken && !storedToken.isRevoked()) {
      storedToken.revoke(input.now ?? new Date());
      await this.refreshTokensRepository.save(storedToken);
    }

    return right(undefined);
  }
}
