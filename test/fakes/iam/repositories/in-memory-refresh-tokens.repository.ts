import type { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import type { RefreshTokensRepository } from '@modules/iam/domain/repositories/refresh-tokens.repository.js';
import type { UniqueEntityID } from '@shared/kernel/unique-entity-id.js';

export class InMemoryRefreshTokensRepository implements RefreshTokensRepository {
  readonly items: RefreshToken[] = [];

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.items.find((token) => token.tokenHash === tokenHash) ?? null;
  }

  async create(token: RefreshToken): Promise<void> {
    this.items.push(token);
  }

  async save(token: RefreshToken): Promise<void> {
    const index = this.items.findIndex((token) => token.id.equals(token.id));
    if (index >= 0) {
      this.items[index] = token;
    }
  }

  async rotate(currentToken: RefreshToken, nextToken: RefreshToken): Promise<void> {
    await this.save(currentToken);
    this.items.push(nextToken);
  }

  async revokeFamily(familyId: UniqueEntityID, revokedAt: Date): Promise<void> {
    for (const token of this.items) {
      if (token.familyId.equals(familyId)) {
        token.revoke(revokedAt);
      }
    }
  }

  async revokeAllForUser(userId: UniqueEntityID, revokedAt: Date): Promise<void> {
    for (const token of this.items) {
      if (token.userId.equals(userId)) {
        token.revoke(revokedAt);
      }
    }
  }
}
