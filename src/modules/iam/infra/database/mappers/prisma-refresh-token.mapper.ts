// eslint-disable-next-line boundaries/dependencies
import type { Prisma, RefreshToken as PrismaRefreshTokenRecord } from '@generated/prisma/client.js';
import { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import { UniqueEntityID } from '@shared/kernel/index.js';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class PrismaRefreshTokenMapper {
  static toDomain(refreshTokenRecord: PrismaRefreshTokenRecord): RefreshToken {
    return RefreshToken.reconstitute(
      {
        userId: new UniqueEntityID(refreshTokenRecord.userId),
        familyId: new UniqueEntityID(refreshTokenRecord.familyId),
        tokenHash: refreshTokenRecord.tokenHash,
        replacedByTokenId: refreshTokenRecord.replacedByTokenId
          ? new UniqueEntityID(refreshTokenRecord.replacedByTokenId)
          : null,
        userAgent: refreshTokenRecord.userAgent,
        ipAddress: refreshTokenRecord.ipAddress,
        expiresAt: refreshTokenRecord.expiresAt,
        revokedAt: refreshTokenRecord.revokedAt,
      },
      new UniqueEntityID(refreshTokenRecord.id),
    );
  }

  static toCreateInput(refreshToken: RefreshToken): Prisma.RefreshTokenUncheckedCreateInput {
    return {
      id: refreshToken.id.toString(),
      userId: refreshToken.userId.toString(),
      familyId: refreshToken.familyId.toString(),
      tokenHash: refreshToken.tokenHash,
      replacedByTokenId: refreshToken.replacedByTokenId?.toString() ?? null,
      userAgent: refreshToken.userAgent,
      ipAddress: refreshToken.ipAddress,
      expiresAt: refreshToken.expiresAt,
      revokedAt: refreshToken.revokedAt,
    };
  }

  static toUpdateInput(refreshToken: RefreshToken): Prisma.RefreshTokenUncheckedUpdateInput {
    return {
      replacedByTokenId: refreshToken.replacedByTokenId?.toString() ?? null,
      revokedAt: refreshToken.revokedAt,
    };
  }
}
