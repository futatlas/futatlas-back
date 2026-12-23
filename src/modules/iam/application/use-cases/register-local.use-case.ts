import type { Locale } from '@futatlas/libs/contracts';
import {
  EmailAlreadyInUseError,
  InvalidDisplayNameError,
  InvalidEmailError,
  WeakPasswordError,
} from '@modules/iam/domain/errors/iam.errors.js';
import { PasswordHasher } from '@modules/iam/domain/services/password-hasher.port.js';
import { UsersRepository } from '@modules/iam/domain/repositories/users.repository.js';
import { left, right, type Either } from '@shared/kernel/either.js';
import type { AuthSessionResult } from './auth-session.result.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { User } from '@modules/iam/domain/entities/user.entity.js';
import { AuthSessionService } from '@modules/iam/domain/services/auth-session.service.js';

const MIN_PASSWORD_LENGHT = 8;
const MAX_PASSWORD_LENGHT = 72;

export interface RegisterLocalUseCaseInput {
  readonly email: string;
  readonly displayName: string;
  readonly password: string;
  readonly preferredLocale?: Locale;
  readonly userAgent?: string | null;
  readonly ipAddress?: string | null;
  readonly now?: Date;
}

export type RegisterLocalError =
  InvalidEmailError | InvalidDisplayNameError | WeakPasswordError | EmailAlreadyInUseError;

export class RegisterLocalUseCase {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly authSessionService: AuthSessionService,
  ) {}

  async execute(
    input: RegisterLocalUseCaseInput,
  ): Promise<Either<RegisterLocalError, AuthSessionResult>> {
    const emailResult = Email.create(input.email);
    if (emailResult.isLeft()) {
      return left(emailResult.value);
    }

    const passwordResult = this.validatePassword(input.password);
    if (passwordResult.isLeft()) {
      return left(passwordResult.value);
    }

    const availabilityResult = await this.ensureEmailAvaiable(emailResult.value);
    if (availabilityResult.isLeft()) {
      return left(availabilityResult.value);
    }

    const now = input.now ?? new Date();
    const userResult = await this.createLocalUser(emailResult.value, input, now);
    if (userResult.isLeft()) {
      return left(userResult.value);
    }

    const user = userResult.value;
    await this.usersRepository.create(user);

    const session = await this.authSessionService.issue({
      user,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
      now,
    });

    return right(session);
  }

  private validatePassword(password: string): Either<WeakPasswordError, void> {
    if (password.length < MIN_PASSWORD_LENGHT || password.length > MAX_PASSWORD_LENGHT) {
      return left(new WeakPasswordError());
    }
    return right(undefined);
  }

  private async ensureEmailAvaiable(email: Email): Promise<Either<EmailAlreadyInUseError, void>> {
    const emailAlreadyExists = await this.usersRepository.findByEmail(email.toString());
    if (emailAlreadyExists) {
      return left(new EmailAlreadyInUseError(email.toString()));
    }
    return right(undefined);
  }

  private async createLocalUser(
    email: Email,
    input: RegisterLocalUseCaseInput,
    now: Date,
  ): Promise<Either<InvalidDisplayNameError, User>> {
    const passwordHash = await this.passwordHasher.hash(input.password);
    return User.create({
      email,
      displayName: input.displayName,
      passwordHash,
      preferredLocale: input.preferredLocale,
      createdAt: now,
    });
  }
}
