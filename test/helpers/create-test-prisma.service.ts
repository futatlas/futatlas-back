import { ConfigService } from '@nestjs/config';
import { type Env, envSchema } from '@shared/config/env.schema.js';
import { PrismaService } from '@shared/database/prisma.service.js';

export function createTestPrismaService(databaseUrl: string): PrismaService {
  const parsedTestEnvironment = envSchema.parse({
    NODE_ENV: 'test',
    PORT: 3000,
    LOG_LEVEL: 'error',
    CORS_ORIGIN: 'http://localhost:5173',
    DATABASE_URL: databaseUrl,
    JWT_SECRET: 'test-jwt-secret-key-with-more-than-32-characters',
    JWT_ACCESS_TTL_SECONDS: 900,
    JWT_REFRESH_TTL_DAYS: 7,
  });

  const testConfigService = new ConfigService<Env, true>(parsedTestEnvironment);
  return new PrismaService(testConfigService);
}
