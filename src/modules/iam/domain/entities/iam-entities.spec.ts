import { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import { UserIdentity } from '@modules/iam/domain/entities/user-identity.entity.js';
import { User } from '@modules/iam/domain/entities/user.entity.js';
import { InvalidDisplayNameError } from '@modules/iam/domain/errors/iam.errors.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { UniqueEntityID } from '@shared/kernel/index.js';

function validEmail(raw = 'manager@futatlas.dev'): Email {
  const result = Email.create(raw);
  if (result.isLeft()) {
    throw result.value;
  }
  return result.value;
}

describe('IAM Domain Entities', () => {
  describe('User', () => {
    it('creates a local user with default VIEWER role, active flag, and trimmed displayName', () => {
      const result = User.create({
        email: validEmail(),
        passwordHash: 'hashed-secret',
        displayName: '  Marcelo Bielsa  ',
      });

      expect(result.isRight()).toBe(true);
      if (result.isRight()) {
        const user = result.value;
        expect(user.email.value).toBe('manager@futatlas.dev');
        expect(user.displayName).toBe('Marcelo Bielsa');
        expect(user.role).toBe('USER');
        expect(user.preferredLocale).toBe('en');
        expect(user.isActive).toBe(true);
        expect(user.hasLocalPassword()).toBe(true);
      }
    });

    it('rejects a displayName shorter than 2 or longer than 120 characters', () => {
      const tooShort = User.create({
        email: validEmail(),
        passwordHash: 'hashed',
        displayName: ' A ',
      });
      const tooLong = User.create({
        email: validEmail(),
        passwordHash: 'hashed',
        displayName: 'A'.repeat(121),
      });

      expect(tooShort.isLeft()).toBe(true);
      expect(tooLong.isLeft()).toBe(true);
      if (tooShort.isLeft()) {
        expect(tooShort.value).toBeInstanceOf(InvalidDisplayNameError);
      }
    });

    it('creates an OAuth user with null passwordHash', () => {
      const result = User.create({
        email: validEmail('oauth@futatlas.dev'),
        displayName: 'OAuth Manager',
        avatarUrl: 'https://cdn.futatlas.dev/avatar.png',
      });

      expect(result.isRight()).toBe(true);
      if (result.isRight()) {
        expect(result.value.passwordHash).toBeNull();
        expect(result.value.hasLocalPassword()).toBe(false);
        expect(result.value.avatarUrl).toBe('https://cdn.futatlas.dev/avatar.png');
      }
    });
  });

  describe('UserIdentity', () => {
    it('links a user to an external OAuth provider account', () => {
      const userId = new UniqueEntityID();
      const identity = UserIdentity.create({
        userId,
        provider: 'github',
        providerAccountId: 'gh-12345',
      });

      expect(identity.userId.equals(userId)).toBe(true);
      expect(identity.provider).toBe('github');
      expect(identity.providerAccountId).toBe('gh-12345');
    });
  });

  describe('RefreshToken', () => {
    it('tracks expiration, revocation, and rotation replacement state', () => {
      const expiresAt = new Date('2026-12-29T12:00:00.000Z');
      const token = RefreshToken.create({
        userId: new UniqueEntityID(),
        tokenHash: 'sha256-hash',
        expiresAt,
        userAgent: 'Vitest',
        ipAddress: '127.0.0.1',
      });

      expect(token.isActive(new Date('2026-12-23T12:00:00.000Z'))).toBe(true);
      expect(token.isExpired(new Date('2026-12-30T00:00:00.000Z'))).toBe(true);
      expect(token.isRevoked()).toBe(false);
      expect(token.isReplaced()).toBe(false);

      const nextId = new UniqueEntityID();
      const rotatedAt = new Date('2026-12-24T12:00:00.000Z');
      token.markReplacedBy(nextId, rotatedAt);

      expect(token.isReplaced()).toBe(true);
      expect(token.isRevoked()).toBe(true);
      expect(token.replacedByTokenId?.equals(nextId)).toBe(true);
      expect(token.revokedAt).toEqual(rotatedAt);
      expect(token.isActive(rotatedAt)).toBe(false);
    });

    it('revokes an active token without marking it as replaced', () => {
      const token = RefreshToken.create({
        userId: new UniqueEntityID(),
        tokenHash: 'sha256-hash-2',
        expiresAt: new Date('2026-12-29T12:00:00.000Z'),
      });
      const revokedAt = new Date('2026-12-23T10:00:00.000Z');

      token.revoke(revokedAt);

      expect(token.isRevoked()).toBe(true);
      expect(token.isReplaced()).toBe(false);
      expect(token.revokedAt).toEqual(revokedAt);
    });
  });
});
