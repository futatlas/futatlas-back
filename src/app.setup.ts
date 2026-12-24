import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '@shared/config/env.schema.js';
import { setupSwagger } from './swagger.js';
import cookieParser from 'cookie-parser';

export function configureApp(app: INestApplication): void {
  const configService = app.get<ConfigService<Env, true>>(ConfigService);
  const corsOrigin = configService.get('CORS_ORIGIN', { infer: true });
  const nodeEnv = configService.get('NODE_ENV', { infer: true });

  app.enableShutdownHooks();
  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  app.use(cookieParser());

  if (nodeEnv !== 'production') {
    setupSwagger(app);
  }
}
