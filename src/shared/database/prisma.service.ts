import { PrismaClient } from '@generated/prisma/client.js';
import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Env } from '@shared/config/env.schema.js';

export function extractSchemaFromDatabaseUrl(connectionString: string): string | undefined {
  const schema = new URL(connectionString).searchParams.get('schema')?.trim();
  return schema && schema.length > 0 ? schema : undefined;
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(@Inject(ConfigService) configService: ConfigService<Env, true>) {
    const connectionString = configService.get('DATABASE_URL', { infer: true });
    const schema = extractSchemaFromDatabaseUrl(connectionString);
    const adapter = new PrismaPg({ connectionString }, schema ? { schema } : undefined);
    super({ adapter });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
