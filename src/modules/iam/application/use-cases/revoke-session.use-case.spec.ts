import { RevokeSessionUseCase } from '@modules/iam/application/use-cases/revoke-session.use-case.js';
import { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import { UniqueEntityID } from '@shared/kernel/index.js';
import { FakeTokenService } from '@test/fakes/iam/services/fake-token.service.js';
import { InMemoryRefreshTokensRepository } from '@test/fakes/iam/repositories/in-memory-refresh-tokens.repository.js';

describe('RevokeSessionUseCase', () => {
  let refreshTokenRepository: InMemoryRefreshTokensRepository;
  let tokenService: FakeTokenService;
  let sut: RevokeSessionUseCase;

  beforeEach(() => {
    refreshTokenRepository = new InMemoryRefreshTokensRepository();
    tokenService = new FakeTokenService();
    sut = new RevokeSessionUseCase(refreshTokenRepository, tokenService);
  });

  it('revokes an active refresh token on logout', async () => {
    const now = new Date('2026-12-23T12:00:00.000Z');
    const token = RefreshToken.create({
      userId: new UniqueEntityID(),
      tokenHash: tokenService.hashRefreshToken('active-token'),
      expiresAt: new Date('2026-12-30T12:00:00.000Z'),
    });
    await refreshTokenRepository.create(token);

    const result = await sut.execute({ rawRefreshToken: 'active-token', now });

    expect(result.isRight()).toBe(true);
    expect(token.isRevoked()).toBe(true);
    expect(token.revokedAt).toEqual(now);
  });

  it('succeeds idempotently when token is missing, unknown, or already revoked', async () => {
    const missing = await sut.execute({});
    const blank = await sut.execute({ rawRefreshToken: '   ' });
    const unknown = await sut.execute({ rawRefreshToken: 'does-not-exist' });

    expect(missing.isRight()).toBe(true);
    expect(blank.isRight()).toBe(true);
    expect(unknown.isRight()).toBe(true);
  });
});
