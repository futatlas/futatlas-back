import {
  type EphemeralTestDatabase,
  createEphemeralTestDatabase,
} from '@test/helpers/ephemeral-database.js';

describe('Ephemeral PostgreSQL schema harness (integration)', () => {
  let dbA: EphemeralTestDatabase;
  let dbB: EphemeralTestDatabase;

  beforeAll(async () => {
    [dbA, dbB] = await Promise.all([createEphemeralTestDatabase(), createEphemeralTestDatabase()]);
  });

  afterAll(async () => {
    await Promise.all([dbA?.cleanup(), dbB?.cleanup()]);
  });

  it('isolates data completely between two ephemeral schemas', async () => {
    const created = await dbA.prisma.user.create({
      data: {
        email: 'scout@futatlas.dev',
        displayName: 'Lead Scout',
      },
    });

    const foundInA = await dbA.prisma.user.findUnique({ where: { id: created.id } });
    const foundInB = await dbB.prisma.user.findUnique({ where: { id: created.id } });

    expect(foundInA?.email).toBe('scout@futatlas.dev');
    expect(foundInB).toBeNull();
  });

  it('enforces the partial unique index on global geo_locations paths', async () => {
    await dbA.prisma.geoLocation.create({
      data: {
        name: 'South America',
        slug: 'south-america',
        type: 'CONTINENT',
        path: '/world/south-america',
        depth: 1,
      },
    });

    await expect(
      dbA.prisma.geoLocation.create({
        data: {
          name: 'South America Duplicate',
          slug: 'south-america-dup',
          type: 'CONTINENT',
          path: '/world/south-america',
          depth: 1,
        },
      }),
    ).rejects.toThrow();
  });
});
