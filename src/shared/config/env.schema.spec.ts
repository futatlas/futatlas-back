import { validateEnv } from '@shared/config/env.schema.js';

const BASE_VALID_ENV = {
  DATABASE_URL: 'postgresql://futatlas:futatlas@127.0.0.1:5432/futatlas_test?schema=public',
  CORS_ORIGIN: 'http://localhost:5173',
  JWT_SECRET: 'test-jwt-secret-key-with-more-than-32-characters',
};

const EXPECTED_DEFAULT_JWT_ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes in seconds
const EXPECTED_DEFAULT_JWT_REFRESH_TTL_DAYS = 7;

describe('Environment validation schema', () => {
  it('parses valid environment variables and applies defaults', () => {
    const parsedEnvironment = validateEnv({
      ...BASE_VALID_ENV,
    });

    expect(parsedEnvironment.NODE_ENV).toBe('development');
    expect(parsedEnvironment.PORT).toBe(3000);
    expect(parsedEnvironment.LOG_LEVEL).toBe('info');
    expect(parsedEnvironment.CORS_ORIGIN).toBe(BASE_VALID_ENV.CORS_ORIGIN);
    expect(parsedEnvironment.DATABASE_URL).toBe(BASE_VALID_ENV.DATABASE_URL);
    expect(parsedEnvironment.JWT_SECRET).toBe(BASE_VALID_ENV.JWT_SECRET);
    expect(parsedEnvironment.JWT_ACCESS_TTL_SECONDS).toBe(EXPECTED_DEFAULT_JWT_ACCESS_TTL_SECONDS);
    expect(parsedEnvironment.JWT_REFRESH_TTL_DAYS).toBe(EXPECTED_DEFAULT_JWT_REFRESH_TTL_DAYS);
  });

  it('coerces PORT and JWT TTL values from strings to integers', () => {
    const parsedEnvironment = validateEnv({
      ...BASE_VALID_ENV,
      PORT: '4000',
      JWT_ACCESS_TTL_SECONDS: '1800',
      JWT_REFRESH_TTL_DAYS: '14',
    });

    expect(parsedEnvironment.PORT).toBe(4000);
    expect(parsedEnvironment.JWT_ACCESS_TTL_SECONDS).toBe(1800);
    expect(parsedEnvironment.JWT_REFRESH_TTL_DAYS).toBe(14);
  });

  it('throws a descriptive error when required variables are missing or invalid', () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: BASE_VALID_ENV.DATABASE_URL,
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/Invalid environment configuration:.*JWT_SECRET/);
  });
});
