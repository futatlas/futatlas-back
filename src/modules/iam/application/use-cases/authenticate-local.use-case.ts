import {
  AccountInactiveError,
  InvalidCredentialsError,
} from '@modules/iam/domain/errors/iam.errors.js';
import { PasswordHasher } from '@modules/iam/domain/services/password-hasher.port.js';
import { UsersRepository } from '@modules/iam/domain/repositories/users.repository.js';
import { left, right, type Either } from '@shared/kernel/either.js';
import type { AuthSessionResult } from './auth-session.result.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { AuthSessionService } from '@modules/iam/domain/services/auth-session.service.js';
import type { User } from '@modules/iam/domain/entities/user.entity.js';

export interface AuthenticateLocalUseCaseInput {
  readonly email: string;
  readonly password: string;
  readonly userAgent?: string | null;
  readonly ipAddress?: string | null;
  readonly now?: Date;
}

export type AuthenticateLocalError = InvalidCredentialsError | AccountInactiveError;

export class AuthenticateLocalUseCase {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly authSessionService: AuthSessionService,
  ) {}

  async execute(
    input: AuthenticateLocalUseCaseInput,
  ): Promise<Either<AuthenticateLocalError, AuthSessionResult>> {
    const userResult = await this.verifyCredentials(input.email, input.password);
    if (userResult.isLeft()) {
      return left(userResult.value);
    }

    const user = userResult.value;
    if (!user.isActive) {
      return left(new AccountInactiveError());
    }

    const session = await this.authSessionService.issue({
      user,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
      now: input.now,
    });

    return right(session);
  }

  private async verifyCredentials(
    rawEmail: string,
    plainPassword: string,
  ): Promise<Either<InvalidCredentialsError, User>> {
    const emailResult = Email.create(rawEmail);
    if (emailResult.isLeft()) {
      return left(new InvalidCredentialsError());
    }

    const user = await this.usersRepository.findByEmail(emailResult.value.toString());
    if (!user?.passwordHash) {
      return left(new InvalidCredentialsError());
    }

    const isPasswordValid = await this.passwordHasher.verify(plainPassword, user.passwordHash);
    if (!isPasswordValid) {
      return left(new InvalidCredentialsError());
    }

    return right(user);
  }
}
