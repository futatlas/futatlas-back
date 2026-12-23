import type { Locale, UserRole } from '@futatlas/libs/contracts';
// eslint-disable-next-line boundaries/dependencies
import type { Prisma, User as PrismaUserRecord } from '@generated/prisma/client.js';
import { User } from '@modules/iam/domain/entities/user.entity.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { UniqueEntityID } from '@shared/kernel/unique-entity-id.js';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class PrismaUserMapper {
  static toDomain(userRecord: PrismaUserRecord): User {
    return User.reconstitute(
      {
        email: Email.reconstitute(userRecord.email),
        passwordHash: userRecord.passwordHash,
        displayName: userRecord.displayName,
        avatarUrl: userRecord.avatarUrl,
        role: userRecord.role as UserRole,
        preferredLocale: userRecord.preferredLocale as Locale,
        isActive: userRecord.isActive,
        createdAt: userRecord.createdAt,
      },
      new UniqueEntityID(userRecord.id),
    );
  }

  static toCreateInput(user: User): Prisma.UserUncheckedCreateInput {
    return {
      id: user.id.toString(),
      email: user.email.toString(),
      passwordHash: user.passwordHash,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      preferredLocale: user.preferredLocale,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  }

  static toUpdateInput(user: User): Prisma.UserUncheckedUpdateInput {
    return {
      email: user.email.toString(),
      passwordHash: user.passwordHash,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      preferredLocale: user.preferredLocale,
      isActive: user.isActive,
    };
  }
}
