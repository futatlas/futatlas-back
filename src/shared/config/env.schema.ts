import { z } from 'zod';

const DEFAULT_JWT_ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes in seconds
const DEFAULT_JWT_REFRESH_TTL_DAYS = 7;

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .refine(
      (value) => value.startsWith('postgresql://') || value.startsWith('postgres://'),
      'DATABASE_URL must use the postgresql:// or postgres:// protocol',
    ),
  CORS_ORIGIN: z.string().url('CORS_ORIGIN must be a valid URL'),
  JWT_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_JWT_ACCESS_TTL_SECONDS),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(DEFAULT_JWT_REFRESH_TTL_DAYS),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(rawEnv: Record<string, unknown>): Env {
  const result = envSchema.safeParse(rawEnv);

  if (!result.success) {
    const formattedIssues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
      .join('; ');

    throw new Error(`Invalid environment configuration: ${formattedIssues}`);
  }

  return result.data;
}
