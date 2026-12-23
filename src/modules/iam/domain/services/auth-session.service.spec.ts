import { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import { User } from '@modules/iam/domain/entities/user.entity.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { InMemoryRefreshTokensRepository } from '@test/fakes/iam/repositories/in-memory-refresh-tokens.repository.js';
import { FakeTokenService } from '@test/fakes/iam/services/fake-token.service.js';
import { AuthSessionService } from './auth-session.service.js';

function createUser(): User {
  const email = Email.create('session@futatlas.dev');
  if (email.isLeft()) {
    throw email.value;
  }
  const user = User.create({ email: email.value, displayName: 'Session User' });
  if (user.isLeft()) {
    throw user.value;
  }
  return user.value;
}

describe('AuthSessionService', () => {
  let refreshTokensRepository: InMemoryRefreshTokensRepository;
  let tokenService: FakeTokenService;
  let sut: AuthSessionService;

  beforeEach(() => {
    refreshTokensRepository = new InMemoryRefreshTokensRepository();
    tokenService = new FakeTokenService();
    sut = new AuthSessionService(refreshTokensRepository, tokenService);
  });

  it('issues an access token and persists a new refresh token family', async () => {
    const user = createUser();
    const session = await sut.issue({
      user,
      userAgent: 'Vitest',
      ipAddress: '127.0.0.1',
    });

    expect(session.user.id.equals(user.id)).toBe(true);
    expect(session.accessToken).toContain(user.id.toString());
    expect(session.expiresInSeconds).toBe(900);
    expect(session.refreshToken).toBe('refresh-raw-1');
    expect(refreshTokensRepository.items).toHaveLength(1);
    expect(refreshTokensRepository.items[0]?.userAgent).toBe('Vitest');
  });

  it('rotates an existing refresh token preserving its familyId', async () => {
    const now = new Date('2026-12-23T12:00:00.000Z');
    const user = createUser();
    const currentToken = RefreshToken.create({
      userId: user.id,
      tokenHash: tokenService.hashRefreshToken('old-raw'),
      expiresAt: new Date('2026-12-30T12:00:00.000Z'),
    });
    await refreshTokensRepository.create(currentToken);

    const rotatedSession = await sut.rotate({ user, currentToken, now });

    expect(rotatedSession.refreshToken).toBe('refresh-raw-1');
    expect(refreshTokensRepository.items).toHaveLength(2);
    const nextToken = refreshTokensRepository.items[1];
    if (!nextToken) {
      throw new Error('Rotated refresh token was not persisted');
    }
    expect(currentToken.isReplaced()).toBe(true);
    expect(currentToken.replacedByTokenId?.equals(nextToken.id)).toBe(true);
    expect(nextToken.familyId.equals(currentToken.familyId)).toBe(true);
  });
});
