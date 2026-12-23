import { User } from '@modules/iam/domain/entities/user.entity.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import { PrismaService } from '@shared/database/prisma.service.js';
import { PrismaUsersRepository } from './prisma-users.repository.js';
import {
  createEphemeralTestDatabase,
  type EphemeralTestDatabase,
} from '@test/helpers/ephemeral-database.js';
import { createTestPrismaService } from '@test/helpers/create-test-prisma.service.js';

function buildUser(overrides: {
  email: string;
  displayName: string;
  role?: 'ADMIN' | 'EDITOR' | 'USER';
  isActive?: boolean;
}): User {
  const emailResult = Email.create(overrides.email);
  if (emailResult.isLeft()) {
    throw emailResult.value;
  }

  const userResult = User.create({
    email: emailResult.value,
    displayName: overrides.displayName,
    passwordHash: 'hashed-password',
    role: overrides.role ?? 'USER',
    isActive: overrides.isActive ?? true,
  });
  if (userResult.isLeft()) {
    throw userResult.value;
  }

  return userResult.value;
}

describe('PrismaUsersRepository (integration)', () => {
  let testDatabase: EphemeralTestDatabase | undefined;
  let prismaService: PrismaService | undefined;
  let usersRepository: PrismaUsersRepository;

  beforeAll(async () => {
    testDatabase = await createEphemeralTestDatabase();
    prismaService = createTestPrismaService(testDatabase.databaseUrl);
    await prismaService.$connect();
    usersRepository = new PrismaUsersRepository(prismaService);
  });

  afterAll(async () => {
    await prismaService?.$disconnect();
    await testDatabase?.cleanup();
  });

  beforeEach(async () => {
    await prismaService?.refreshToken.deleteMany();
    await prismaService?.user.deleteMany();
  });

  it('creates, finds by id/email, and saves updated user state', async () => {
    const newUser = buildUser({
      email: 'coach@futatlas.dev',
      displayName: 'Tactical Coach',
    });

    await usersRepository.create(newUser);

    const foundById = await usersRepository.findById(newUser.id);
    const foundByEmail = await usersRepository.findByEmail('  COACH@FutAtlas.DEV  ');

    expect(foundById?.email.value).toBe('coach@futatlas.dev');
    expect(foundByEmail?.id.equals(newUser.id)).toBe(true);

    newUser.changeRole('ADMIN');
    newUser.setActive(false);
    await usersRepository.save(newUser);

    const updatedUser = await usersRepository.findById(newUser.id);
    expect(updatedUser?.role).toBe('ADMIN');
    expect(updatedUser?.isActive).toBe(false);
  });

  it('counts active admins and filters paginated user lists', async () => {
    await usersRepository.create(
      buildUser({ email: 'admin1@futatlas.dev', displayName: 'Alpha Admin', role: 'ADMIN' }),
    );
    await usersRepository.create(
      buildUser({
        email: 'admin2@futatlas.dev',
        displayName: 'Inactive Admin',
        role: 'ADMIN',
        isActive: false,
      }),
    );
    await usersRepository.create(
      buildUser({ email: 'editor@futatlas.dev', displayName: 'Beta Editor', role: 'EDITOR' }),
    );

    expect(await usersRepository.countActiveAdmins()).toBe(1);

    const activeAdminsPage = await usersRepository.list({
      page: 1,
      pageSize: 10,
      role: 'ADMIN',
      isActive: true,
    });
    expect(activeAdminsPage.totalItems).toBe(1);
    expect(activeAdminsPage.items[0]?.email.value).toBe('admin1@futatlas.dev');

    const searchResult = await usersRepository.list({
      page: 1,
      pageSize: 10,
      search: 'beta',
      sortBy: 'displayName',
      sortOrder: 'asc',
    });
    expect(searchResult.totalItems).toBe(1);
    expect(searchResult.items[0]?.displayName).toBe('Beta Editor');
  });
});
