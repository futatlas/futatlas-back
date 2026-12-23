import { RegisterLocalUseCase } from '@modules/iam/application/use-cases/register-local.use-case.js';
import {
  EmailAlreadyInUseError,
  InvalidDisplayNameError,
  InvalidEmailError,
  WeakPasswordError,
} from '@modules/iam/domain/errors/iam.errors.js';
import { FakePasswordHasher } from '@test/fakes/iam/services/fake-password-hasher.js';
import { FakeTokenService } from '@test/fakes/iam/services/fake-token.service.js';
import { InMemoryRefreshTokensRepository } from '@test/fakes/iam/repositories/in-memory-refresh-tokens.repository.js';
import { InMemoryUsersRepository } from '@test/fakes/iam/repositories/in-memory-users.repository.js';
import { AuthSessionService } from '@modules/iam/domain/services/auth-session.service.js';

describe('RegisterLocalUseCase', () => {
  let usersRepository: InMemoryUsersRepository;
  let refreshTokensRepository: InMemoryRefreshTokensRepository;
  let passwordHasher: FakePasswordHasher;
  let tokenService: FakeTokenService;
  let authSessionService: AuthSessionService;
  let sut: RegisterLocalUseCase;

  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    refreshTokensRepository = new InMemoryRefreshTokensRepository();
    passwordHasher = new FakePasswordHasher();
    tokenService = new FakeTokenService();
    authSessionService = new AuthSessionService(refreshTokensRepository, tokenService);
    sut = new RegisterLocalUseCase(usersRepository, passwordHasher, authSessionService);
  });

  it('registers a new local user, hashes password, and persists initial refresh token', async () => {
    const result = await sut.execute({
      email: '  Scout@FutAtlas.DEV  ',
      displayName: '  Marcelo Bielsa  ',
      password: 'strong-password-123',
      preferredLocale: 'pt-BR',
      userAgent: 'Vitest',
      ipAddress: '127.0.0.1',
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.user.email.value).toBe('scout@futatlas.dev');
      expect(result.value.user.displayName).toBe('Marcelo Bielsa');
      expect(result.value.user.role).toBe('USER');
      expect(result.value.user.preferredLocale).toBe('pt-BR');
      expect(result.value.user.passwordHash).toBe('hashed:strong-password-123');
      expect(result.value.accessToken).toContain(result.value.user.id.toString());
      expect(result.value.expiresInSeconds).toBe(900);
      expect(result.value.refreshToken).toBe('refresh-raw-1');
    }

    expect(usersRepository.items).toHaveLength(1);
    expect(refreshTokensRepository.items).toHaveLength(1);
    expect(refreshTokensRepository.items[0]?.tokenHash).toBe('hash:refresh-raw-1');
  });

  it('rejects duplicate emails case-insensitively', async () => {
    await sut.execute({
      email: 'first@futatlas.dev',
      displayName: 'First User',
      password: 'strong-password-123',
    });

    const duplicate = await sut.execute({
      email: 'FIRST@futatlas.dev',
      displayName: 'Second User',
      password: 'strong-password-123',
    });

    expect(duplicate.isLeft()).toBe(true);
    if (duplicate.isLeft()) {
      expect(duplicate.value).toBeInstanceOf(EmailAlreadyInUseError);
    }
    expect(usersRepository.items).toHaveLength(1);
  });

  it('rejects invalid email, weak password, and invalid displayName', async () => {
    const badEmail = await sut.execute({
      email: 'not-an-email',
      displayName: 'Valid Name',
      password: 'strong-password-123',
    });
    expect(badEmail.isLeft() && badEmail.value instanceof InvalidEmailError).toBe(true);

    const shortPassword = await sut.execute({
      email: 'valid@futatlas.dev',
      displayName: 'Valid Name',
      password: 'short',
    });
    expect(shortPassword.isLeft() && shortPassword.value instanceof WeakPasswordError).toBe(true);

    const longPassword = await sut.execute({
      email: 'valid@futatlas.dev',
      displayName: 'Valid Name',
      password: 'x'.repeat(73),
    });
    expect(longPassword.isLeft() && longPassword.value instanceof WeakPasswordError).toBe(true);

    const badName = await sut.execute({
      email: 'valid@futatlas.dev',
      displayName: 'A',
      password: 'strong-password-123',
    });
    expect(badName.isLeft() && badName.value instanceof InvalidDisplayNameError).toBe(true);
  });
});
