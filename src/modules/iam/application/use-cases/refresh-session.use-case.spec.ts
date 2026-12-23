import { RefreshSessionUseCase } from '@modules/iam/application/use-cases/refresh-session.use-case.js';
import { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import { User } from '@modules/iam/domain/entities/user.entity.js';
import {
  AccountInactiveError,
  InvalidRefreshTokenError,
  RefreshTokenReuseDetectedError,
} from '@modules/iam/domain/errors/iam.errors.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { UniqueEntityID } from '@shared/kernel/index.js';
import { FakeTokenService } from '@test/fakes/iam/services/fake-token.service.js';
import { InMemoryRefreshTokensRepository } from '@test/fakes/iam/repositories/in-memory-refresh-tokens.repository.js';
import { InMemoryUsersRepository } from '@test/fakes/iam/repositories/in-memory-users.repository.js';
import { AuthSessionService } from '@modules/iam/domain/services/auth-session.service.js';

function createActiveUser(isActive = true): User {
  const email = Email.create('player@futatlas.dev');
  if (email.isLeft()) {
    throw email.value;
  }
  const user = User.create({ email: email.value, displayName: 'Player', isActive });
  if (user.isLeft()) {
    throw user.value;
  }
  return user.value;
}

describe('RefreshSessionUseCase', () => {
  let usersRepository: InMemoryUsersRepository;
  let refreshTokensRepository: InMemoryRefreshTokensRepository;
  let tokenService: FakeTokenService;
  let authSessionService: AuthSessionService;
  let sut: RefreshSessionUseCase;

  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    refreshTokensRepository = new InMemoryRefreshTokensRepository();
    tokenService = new FakeTokenService();
    authSessionService = new AuthSessionService(refreshTokensRepository, tokenService);
    sut = new RefreshSessionUseCase(
      usersRepository,
      refreshTokensRepository,
      tokenService,
      authSessionService,
    );
  });

  it('rotates an active refresh token within the same family and revokes the previous one', async () => {
    const now = new Date('2026-12-23T12:00:00.000Z');
    const user = createActiveUser();
    await usersRepository.create(user);

    const initial = RefreshToken.create({
      userId: user.id,
      tokenHash: tokenService.hashRefreshToken('token-v1'),
      expiresAt: new Date('2026-12-30T12:00:00.000Z'),
    });
    await refreshTokensRepository.create(initial);

    const result = await sut.execute({ rawRefreshToken: 'token-v1', now });

    expect(result.isRight()).toBe(true);
    expect(refreshTokensRepository.items).toHaveLength(2);

    const rotated = refreshTokensRepository.items[1];
    expect(initial.isReplaced()).toBe(true);
    expect(initial.isRevoked()).toBe(true);
    expect(rotated).toBeDefined();
    if (rotated) {
      expect(initial.replacedByTokenId?.equals(rotated.id)).toBe(true);
      expect(rotated.familyId.equals(initial.familyId)).toBe(true);
    }
  });

  it('detects reuse of an already rotated token and revokes the entire session family', async () => {
    const now = new Date('2026-12-23T12:00:00.000Z');
    const user = createActiveUser();
    await usersRepository.create(user);

    const tokenV1 = RefreshToken.create({
      userId: user.id,
      tokenHash: tokenService.hashRefreshToken('token-v1'),
      expiresAt: new Date('2026-12-30T12:00:00.000Z'),
    });
    await refreshTokensRepository.create(tokenV1);

    const firstRefresh = await sut.execute({ rawRefreshToken: 'token-v1', now });
    expect(firstRefresh.isRight()).toBe(true);

    const tokenV2 = refreshTokensRepository.items[1];
    if (!tokenV2) {
      throw new Error('Expected rotated refresh token to exist');
    }
    expect(tokenV2.isActive(now)).toBe(true);

    const replay = await sut.execute({
      rawRefreshToken: 'token-v1',
      now: new Date('2026-12-23T12:05:00.000Z'),
    });

    expect(replay.isLeft()).toBe(true);
    if (replay.isLeft()) {
      expect(replay.value).toBeInstanceOf(RefreshTokenReuseDetectedError);
    }
    expect(tokenV2.isRevoked()).toBe(true);
  });

  it('rejects blank, unknown, expired, or manually revoked refresh tokens', async () => {
    const now = new Date('2026-12-23T12:00:00.000Z');
    const user = createActiveUser();
    await usersRepository.create(user);

    const expired = RefreshToken.create({
      userId: user.id,
      tokenHash: tokenService.hashRefreshToken('expired-token'),
      expiresAt: new Date('2026-12-22T12:00:00.000Z'),
    });
    const revoked = RefreshToken.create({
      userId: user.id,
      tokenHash: tokenService.hashRefreshToken('revoked-token'),
      expiresAt: new Date('2026-12-30T12:00:00.000Z'),
    });
    revoked.revoke(now);
    const orphan = RefreshToken.create({
      userId: new UniqueEntityID(),
      tokenHash: tokenService.hashRefreshToken('orphan-token'),
      expiresAt: new Date('2026-12-30T12:00:00.000Z'),
    });

    await refreshTokensRepository.create(expired);
    await refreshTokensRepository.create(revoked);
    await refreshTokensRepository.create(orphan);

    for (const raw of ['   ', 'unknown', 'expired-token', 'revoked-token', 'orphan-token']) {
      const result = await sut.execute({ rawRefreshToken: raw, now });
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value).toBeInstanceOf(InvalidRefreshTokenError);
      }
    }
  });

  it('revokes session family and returns AccountInactiveError if user was deactivated', async () => {
    const now = new Date('2026-12-23T12:00:00.000Z');
    const inactiveUser = createActiveUser(false);
    await usersRepository.create(inactiveUser);

    const token = RefreshToken.create({
      userId: inactiveUser.id,
      tokenHash: tokenService.hashRefreshToken('inactive-user-token'),
      expiresAt: new Date('2026-12-30T12:00:00.000Z'),
    });
    await refreshTokensRepository.create(token);

    const result = await sut.execute({ rawRefreshToken: 'inactive-user-token', now });

    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value).toBeInstanceOf(AccountInactiveError);
    }
    expect(token.isRevoked()).toBe(true);
  });
});
