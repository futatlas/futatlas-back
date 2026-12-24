import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from '@shared/config/env.schema.js';
import { DatabaseModule } from '@shared/database/database.module.js';
import { HttpModule } from '@shared/http/http.module.js';
import { HealthController } from './health.controller.js';
import { IamModule } from '@modules/iam/iam.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: envSchema,
    }),
    DatabaseModule,
    HttpModule,
    IamModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
