import { describe, expect, it } from 'vitest';
import { validateEnv } from '@shared/config/env.schema.js';

describe('Environment validation schema', () => {
  it('parses valid environment variables and applies defaults', () => {
    const parsed = validateEnv({
      DATABASE_URL: 'postgresql://futatlas:futatlas@localhost:5432/futatlas_dev?schema=public',
      CORS_ORIGIN: 'http://localhost:5173',
    });

    expect(parsed).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      LOG_LEVEL: 'info',
      CORS_ORIGIN: 'http://localhost:5173',
      DATABASE_URL: 'postgresql://futatlas:futatlas@localhost:5432/futatlas_dev?schema=public',
    });
  });

  it('coerces PORT from string to integer', () => {
    const parsed = validateEnv({
      PORT: '4000',
      DATABASE_URL: 'postgresql://futatlas:futatlas@localhost:5432/futatlas_dev',
      CORS_ORIGIN: 'http://localhost:5173',
    });

    expect(parsed.PORT).toBe(4000);
  });

  it('throws a clear error when required variables are missing or malformed', () => {
    expect(() =>
      validateEnv({
        PORT: 'not-a-number',
        DATABASE_URL: 'mysql://wrong-protocol',
        CORS_ORIGIN: 'invalid-url',
      }),
    ).toThrow(/Invalid environment configuration/);
  });
});
