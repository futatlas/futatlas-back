import { AuthenticateLocalUseCase } from '@modules/iam/application/use-cases/authenticate-local.use-case.js';
import { User } from '@modules/iam/domain/entities/user.entity.js';
import {
  AccountInactiveError,
  InvalidCredentialsError,
} from '@modules/iam/domain/errors/iam.errors.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { FakePasswordHasher } from '@test/fakes/iam/services/fake-password-hasher.js';
import { FakeTokenService } from '@test/fakes/iam/services/fake-token.service.js';
import { InMemoryRefreshTokensRepository } from '@test/fakes/iam/repositories/in-memory-refresh-tokens.repository.js';
import { InMemoryUsersRepository } from '@test/fakes/iam/repositories/in-memory-users.repository.js';
import { AuthSessionService } from '@modules/iam/domain/services/auth-session.service.js';

function makeUser(overrides: { email?: string; passwordHash?: string | null; isActive?: boolean }) {
  const email = Email.create(overrides.email ?? 'coach@futatlas.dev');
  if (email.isLeft()) {
    throw email.value;
  }
  const user = User.create({
    email: email.value,
    displayName: 'Coach',
    passwordHash:
      overrides.passwordHash === undefined ? 'hashed:secret123' : overrides.passwordHash,
    isActive: overrides.isActive ?? true,
  });
  if (user.isLeft()) {
    throw user.value;
  }
  return user.value;
}

describe('AuthenticateLocalUseCase', () => {
  let usersRepository: InMemoryUsersRepository;
  let refreshTokensRepository: InMemoryRefreshTokensRepository;
  let passwordHasher: FakePasswordHasher;
  let tokenService: FakeTokenService;
  let authSessionService: AuthSessionService;
  let sut: AuthenticateLocalUseCase;

  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    refreshTokensRepository = new InMemoryRefreshTokensRepository();
    passwordHasher = new FakePasswordHasher();
    tokenService = new FakeTokenService();
    authSessionService = new AuthSessionService(refreshTokensRepository, tokenService);
    sut = new AuthenticateLocalUseCase(usersRepository, passwordHasher, authSessionService);
  });

  it('authenticates an active local user and issues a new token family', async () => {
    const user = makeUser({});
    await usersRepository.create(user);

    const result = await sut.execute({
      email: '  COACH@FutAtlas.DEV ',
      password: 'secret123',
      userAgent: 'Chrome',
      ipAddress: '10.0.0.1',
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.user.id.equals(user.id)).toBe(true);
      expect(result.value.accessToken).toContain(user.id.toString());
      expect(result.value.refreshToken).toBe('refresh-raw-1');
    }
    expect(refreshTokensRepository.items).toHaveLength(1);
  });

  it('returns InvalidCredentialsError for unknown email, malformed email, wrong password, or OAuth-only user', async () => {
    await usersRepository.create(makeUser({ email: 'local@futatlas.dev' }));
    await usersRepository.create(makeUser({ email: 'oauth@futatlas.dev', passwordHash: null }));

    const unknown = await sut.execute({ email: 'ghost@futatlas.dev', password: 'secret123' });
    const malformed = await sut.execute({ email: 'bad-email', password: 'secret123' });
    const wrongPass = await sut.execute({ email: 'local@futatlas.dev', password: 'wrong' });
    const oauthOnly = await sut.execute({ email: 'oauth@futatlas.dev', password: 'secret123' });

    for (const attempt of [unknown, malformed, wrongPass, oauthOnly]) {
      expect(attempt.isLeft()).toBe(true);
      if (attempt.isLeft()) {
        expect(attempt.value).toBeInstanceOf(InvalidCredentialsError);
      }
    }
    expect(refreshTokensRepository.items).toHaveLength(0);
  });

  it('returns AccountInactiveError when credentials match an inactive user', async () => {
    await usersRepository.create(makeUser({ isActive: false }));

    const result = await sut.execute({
      email: 'coach@futatlas.dev',
      password: 'secret123',
    });

    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value).toBeInstanceOf(AccountInactiveError);
    }
  });
});
