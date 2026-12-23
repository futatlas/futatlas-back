import type { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import type { RefreshTokensRepository } from '@modules/iam/domain/repositories/refresh-tokens.repository.js';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@shared/database/prisma.service.js';
import { PrismaRefreshTokenMapper } from '../mappers/prisma-refresh-token.mapper.js';
import type { UniqueEntityID } from '@shared/kernel/unique-entity-id.js';

@Injectable()
export class PrismaRefreshTokensRepository implements RefreshTokensRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const refreshToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    return refreshToken ? PrismaRefreshTokenMapper.toDomain(refreshToken) : null;
  }

  async create(refreshToken: RefreshToken): Promise<void> {
    await this.prisma.refreshToken.create({
      data: PrismaRefreshTokenMapper.toCreateInput(refreshToken),
    });
  }

  async save(refreshToken: RefreshToken): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id: refreshToken.id.toString() },
      data: PrismaRefreshTokenMapper.toUpdateInput(refreshToken),
    });
  }

  async rotate(currentToken: RefreshToken, nextToken: RefreshToken): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: currentToken.id.toString() },
        data: PrismaRefreshTokenMapper.toUpdateInput(currentToken),
      }),
      this.prisma.refreshToken.create({
        data: PrismaRefreshTokenMapper.toCreateInput(nextToken),
      }),
    ]);
  }

  async revokeFamily(familyId: UniqueEntityID, revokedAt: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: {
        familyId: familyId.toString(),
        revokedAt: null,
      },
      data: { revokedAt },
    });
  }

  async revokeAllForUser(userId: UniqueEntityID, revokedAt: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: {
        userId: userId.toString(),
        revokedAt: null,
      },
      data: { revokedAt },
    });
  }
}
