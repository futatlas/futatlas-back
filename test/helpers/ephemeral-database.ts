import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient } from '@generated/prisma/client.js';

export interface EphemeralTestDatabase {
  readonly schemaName: string;
  readonly databaseUrl: string;
  readonly prisma: PrismaClient;
  cleanup(): Promise<void>;
}

function getBaseDatabaseUrl(): string {
  const baseUrl = process.env['DATABASE_URL'];
  if (!baseUrl) {
    throw new Error('DATABASE_URL must be defined to run integration tests');
  }
  return baseUrl;
}

function buildSchemaDatabaseUrl(baseUrl: string, schemaName: string): string {
  const parsed = new URL(baseUrl);
  parsed.searchParams.set('schema', schemaName);
  return parsed.toString();
}

export async function createEphemeralTestDatabase(): Promise<EphemeralTestDatabase> {
  const baseUrl = getBaseDatabaseUrl();
  const schemaName = `test_${randomUUID().replace(/-/g, '')}`;
  const databaseUrl = buildSchemaDatabaseUrl(baseUrl, schemaName);

  const adminClient = new pg.Client({ connectionString: baseUrl });
  await adminClient.connect();
  try {
    await adminClient.query(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);
  } finally {
    await adminClient.end();
  }

  try {
    execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
      },
      stdio: 'pipe',
      shell: process.platform === 'win32',
    });
  } catch (error) {
    const dropClient = new pg.Client({ connectionString: baseUrl });
    await dropClient.connect();
    try {
      await dropClient.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
    } finally {
      await dropClient.end();
    }
    throw error;
  }

  const adapter = new PrismaPg({ connectionString: databaseUrl }, { schema: schemaName });
  const prisma = new PrismaClient({ adapter });
  await prisma.$connect();

  let cleanedUp = false;

  return {
    schemaName,
    databaseUrl,
    prisma,
    async cleanup(): Promise<void> {
      if (cleanedUp) {
        return;
      }
      cleanedUp = true;

      await prisma.$disconnect();

      const dropClient = new pg.Client({ connectionString: baseUrl });
      await dropClient.connect();
      try {
        await dropClient.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
      } finally {
        await dropClient.end();
      }
    },
  };
}
