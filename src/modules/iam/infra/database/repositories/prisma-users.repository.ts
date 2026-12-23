import type { User } from '@modules/iam/domain/entities/user.entity.js';
import type {
  ListUsersFilter,
  ListUsersResult,
  UsersRepository,
} from '@modules/iam/domain/repositories/users.repository.js';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@shared/database/prisma.service.js';
import type { UniqueEntityID } from '@shared/kernel/unique-entity-id.js';
import { PrismaUserMapper } from '../mappers/prisma-user.mapper.js';
// eslint-disable-next-line boundaries/dependencies
import type { Prisma } from '@generated/prisma/client.js';
import type { SortOrder } from '@futatlas/libs/contracts';

const ALLOWED_USER_SOLT_FIELDS = new Set(['createdAt', 'displayName', 'email', 'role']);

@Injectable()
export class PrismaUsersRepository implements UsersRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async findById(userId: UniqueEntityID): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { id: userId.toString() } });

    return user ? PrismaUserMapper.toDomain(user) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    return user ? PrismaUserMapper.toDomain(user) : null;
  }

  async countActiveAdmins(): Promise<number> {
    return this.prisma.user.count({
      where: {
        role: 'ADMIN',
        isActive: true,
      },
    });
  }

  async list(filter: ListUsersFilter): Promise<ListUsersResult> {
    const whereClause = this.buildListWhereClause(filter);
    const orderByClause = this.buildListOrderBy(filter.sortBy, filter.sortOrder);
    const skipRows = (filter.page - 1) * filter.pageSize;

    const [userRecords, totalItems] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where: whereClause,
        orderBy: orderByClause,
        skip: skipRows,
        take: filter.pageSize,
      }),
      this.prisma.user.count({ where: whereClause }),
    ]);

    return {
      items: userRecords.map(PrismaUserMapper.toDomain),
      totalItems,
    };
  }

  async create(user: User): Promise<void> {
    await this.prisma.user.create({
      data: PrismaUserMapper.toCreateInput(user),
    });
  }

  async save(user: User): Promise<void> {
    await this.prisma.user.update({
      where: { id: user.id.toString() },
      data: PrismaUserMapper.toUpdateInput(user),
    });
  }

  private buildListWhereClause(filter: ListUsersFilter): Prisma.UserWhereInput {
    const trimmedSearch = filter.search?.trim();

    return {
      ...(filter.role !== undefined ? { role: filter.role } : {}),
      ...(filter.isActive !== undefined ? { isActive: filter.isActive } : {}),
      ...(trimmedSearch
        ? {
            OR: [
              { displayName: { contains: trimmedSearch, mode: 'insensitive' } },
              { email: { contains: trimmedSearch, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
  }

  private buildListOrderBy(
    sortBy?: string,
    sortOrder: SortOrder = 'desc',
  ): Prisma.UserOrderByWithRelationInput {
    const resolvedField = sortBy && ALLOWED_USER_SOLT_FIELDS.has(sortBy) ? sortBy : 'createdAt';
    return { [resolvedField]: sortOrder };
  }
}
