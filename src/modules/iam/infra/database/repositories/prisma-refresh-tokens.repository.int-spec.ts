import { RefreshToken } from '@modules/iam/domain/entities/refresh-token.entity.js';
import { User } from '@modules/iam/domain/entities/user.entity.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { PrismaService } from '@shared/database/prisma.service.js';
import {
  createEphemeralTestDatabase,
  type EphemeralTestDatabase,
} from '@test/helpers/ephemeral-database.js';
import { PrismaUsersRepository } from './prisma-users.repository.js';
import { PrismaRefreshTokensRepository } from './prisma-refresh-tokens.repository.js';
import { createTestPrismaService } from '@test/helpers/create-test-prisma.service.js';

function buildOwnerUser(emailRaw = 'session@futatlas.dev'): User {
  const emailResult = Email.create(emailRaw);
  if (emailResult.isLeft()) {
    throw emailResult.value;
  }

  const userResult = User.create({
    email: emailResult.value,
    displayName: 'Session Owner',
    passwordHash: 'hashed-password',
  });
  if (userResult.isLeft()) {
    throw userResult.value;
  }

  return userResult.value;
}

describe('PrismaRefreshTokensRepository (integration)', () => {
  let testDatabase: EphemeralTestDatabase | undefined;
  let prismaService: PrismaService | undefined;
  let usersRepository: PrismaUsersRepository;
  let refreshTokensRepository: PrismaRefreshTokensRepository;

  beforeAll(async () => {
    testDatabase = await createEphemeralTestDatabase();
    prismaService = createTestPrismaService(testDatabase.databaseUrl);
    await prismaService.$connect();
    usersRepository = new PrismaUsersRepository(prismaService);
    refreshTokensRepository = new PrismaRefreshTokensRepository(prismaService);
  });

  afterAll(async () => {
    await prismaService?.$disconnect();
    await testDatabase?.cleanup();
  });

  beforeEach(async () => {
    await prismaService?.refreshToken.deleteMany();
    await prismaService?.user.deleteMany();
  });

  it('persists, rotates atomically, and revokes an entire token family', async () => {
    const ownerUser = buildOwnerUser();
    await usersRepository.create(ownerUser);

    const expiresAt = new Date('2026-12-30T12:00:00.000Z');
    const initialToken = RefreshToken.create({
      userId: ownerUser.id,
      tokenHash: 'hash-v1',
      expiresAt,
      userAgent: 'Vitest',
      ipAddress: '127.0.0.1',
    });
    await refreshTokensRepository.create(initialToken);

    const replacementToken = RefreshToken.create({
      userId: ownerUser.id,
      familyId: initialToken.familyId,
      tokenHash: 'hash-v2',
      expiresAt,
    });
    const rotatedAt = new Date('2026-12-24T12:00:00.000Z');
    initialToken.markReplacedBy(replacementToken.id, rotatedAt);

    await refreshTokensRepository.rotate(initialToken, replacementToken);

    const persistedInitial = await refreshTokensRepository.findByTokenHash('hash-v1');
    const persistedReplacement = await refreshTokensRepository.findByTokenHash('hash-v2');

    expect(persistedInitial?.isReplaced()).toBe(true);
    expect(persistedInitial?.replacedByTokenId?.equals(replacementToken.id)).toBe(true);
    expect(persistedReplacement?.familyId.equals(initialToken.familyId)).toBe(true);
    expect(persistedReplacement?.isRevoked()).toBe(false);

    const familyRevokedAt = new Date('2026-12-25T12:00:00.000Z');
    await refreshTokensRepository.revokeFamily(initialToken.familyId, familyRevokedAt);

    const revokedReplacement = await refreshTokensRepository.findByTokenHash('hash-v2');
    expect(revokedReplacement?.revokedAt).toEqual(familyRevokedAt);
    // Original rotation timestamp must not be overwritten by revokeFamily
    const untouchedInitial = await refreshTokensRepository.findByTokenHash('hash-v1');
    expect(untouchedInitial?.revokedAt).toEqual(rotatedAt);
  });

  it('revokes all active tokens for a given user across distinct families', async () => {
    const ownerUser = buildOwnerUser('multi@futatlas.dev');
    await usersRepository.create(ownerUser);

    const expiresAt = new Date('2026-12-30T12:00:00.000Z');
    const firstDeviceToken = RefreshToken.create({
      userId: ownerUser.id,
      tokenHash: 'device-1-hash',
      expiresAt,
    });
    const secondDeviceToken = RefreshToken.create({
      userId: ownerUser.id,
      tokenHash: 'device-2-hash',
      expiresAt,
    });

    await refreshTokensRepository.create(firstDeviceToken);
    await refreshTokensRepository.create(secondDeviceToken);

    const revokedAt = new Date('2026-12-25T15:00:00.000Z');
    await refreshTokensRepository.revokeAllForUser(ownerUser.id, revokedAt);

    const storedFirst = await refreshTokensRepository.findByTokenHash('device-1-hash');
    const storedSecond = await refreshTokensRepository.findByTokenHash('device-2-hash');

    expect(storedFirst?.isRevoked()).toBe(true);
    expect(storedSecond?.isRevoked()).toBe(true);
  });
});
