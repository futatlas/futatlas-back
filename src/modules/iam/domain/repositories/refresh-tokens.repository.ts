import type { UniqueEntityID } from '@shared/kernel/index.js';
import type { RefreshToken } from '../entities/refresh-token.entity.js';

export const REFRESH_TOKENS_REPOSITORY = Symbol('REFRESH_TOKENS_REPOSITORY');

export interface RotateToken {
  currentToken: RefreshToken;
  nextToken: RefreshToken;
}

export interface RefreshTokensRepository {
  findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  create(token: RefreshToken): Promise<void>;
  save(token: RefreshToken): Promise<void>;
  rotate(currentToken: RefreshToken, nextToken: RefreshToken): Promise<void>;
  revokeFamily(familyId: UniqueEntityID, revokedAt: Date): Promise<void>;
  revokeAllForUser(userId: UniqueEntityID, revokedAt: Date): Promise<void>;
}
