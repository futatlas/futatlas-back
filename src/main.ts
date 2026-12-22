import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { Env } from '@shared/config/env.schema.js';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { SWAGGER_PATH } from './swagger.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const configService = app.get<ConfigService<Env, true>>(ConfigService);
  const port = configService.get('PORT', { infer: true });
  const nodeEnv = configService.get('NODE_ENV', { infer: true });

  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(`FutAtlas API listening on http://localhost:${String(port)}/api/v1`);
  if (nodeEnv !== 'production') {
    logger.log(`OpenAPI docs available at http://localhost:${String(port)}/${SWAGGER_PATH}`);
  }
}

void bootstrap();
