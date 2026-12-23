import {
  AggregateRoot,
  type Either,
  type UniqueEntityID,
  left,
  right,
} from '@shared/kernel/index.js';
import { InvalidDisplayNameError } from '../errors/iam.errors.js';
import type { Email } from '../value-objects/email.vo.js';
import type { Locale, UserRole } from '@futatlas/libs/contracts';
import type { Optional } from '@shared/kernel/optional.js';

export interface UserProps {
  email: Email;
  passwordHash: string | null;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  preferredLocale: Locale;
  isActive: boolean;
  createdAt: Date;
}

function validateDisplayName(raw: string): Either<InvalidDisplayNameError, string> {
  const trimmed = raw.trim();
  if (trimmed.length < 2 || trimmed.length > 120) {
    return left(new InvalidDisplayNameError());
  }
  return right(trimmed);
}

export class User extends AggregateRoot<UserProps> {
  private constructor(props: UserProps, id?: UniqueEntityID) {
    super(props, id);
  }

  get email(): Email {
    return this.props.email;
  }

  get passwordHash(): string | null {
    return this.props.passwordHash;
  }

  get displayName(): string {
    return this.props.displayName;
  }

  get avatarUrl(): string | null {
    return this.props.avatarUrl;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get preferredLocale(): Locale {
    return this.props.preferredLocale;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  hasLocalPassword(): boolean {
    return this.props.passwordHash !== null;
  }

  isAdmin(): boolean {
    return this.props.role === 'ADMIN';
  }

  changeRole(role: UserRole): void {
    this.props.role = role;
  }

  setActive(isActive: boolean): void {
    this.props.isActive = isActive;
  }

  static create(
    props: Optional<
      UserProps,
      'passwordHash' | 'avatarUrl' | 'role' | 'preferredLocale' | 'isActive' | 'createdAt'
    >,
    id?: UniqueEntityID,
  ): Either<InvalidDisplayNameError, User> {
    const validatedName = validateDisplayName(props.displayName);
    if (validatedName.isLeft()) {
      return left(validatedName.value);
    }

    return right(
      new User(
        {
          email: props.email,
          displayName: validatedName.value,
          passwordHash: props.passwordHash ?? null,
          avatarUrl: props.avatarUrl ?? null,
          role: props.role ?? 'USER',
          preferredLocale: props.preferredLocale ?? 'en',
          isActive: props.isActive ?? true,
          createdAt: props.createdAt ?? new Date(),
        },
        id,
      ),
    );
  }

  static reconstitute(props: UserProps, id: UniqueEntityID): User {
    return new User(props, id);
  }
}
