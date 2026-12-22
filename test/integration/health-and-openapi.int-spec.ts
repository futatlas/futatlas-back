import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  type EphemeralDatabase,
  createEphemeralDatabase,
} from '@test/helpers/ephemeral-database.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { SWAGGER_JSON_PATH } from '../../src/swagger.js';

describe('HTTP Health & OpenAPI bootstrap (integration)', () => {
  let db: EphemeralDatabase;
  let app: INestApplication;
  let previousDatabaseUrl: string | undefined;

  beforeAll(async () => {
    previousDatabaseUrl = process.env['DATABASE_URL'];
    db = await createEphemeralDatabase();
    process.env['DATABASE_URL'] = db.databaseUrl;

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await db?.cleanup();
    if (previousDatabaseUrl === undefined) {
      delete process.env['DATABASE_URL'];
    } else {
      process.env['DATABASE_URL'] = previousDatabaseUrl;
    }
  });

  it('GET /api/v1/health returns 200 with database status up', async () => {
    const server = app.getHttpServer() as Server;
    const response = await request(server).get('/api/v1/health').expect(200);

    expect(response.body).toMatchObject({
      status: 'ok',
      database: 'up',
    });
    expect(typeof response.body.timestamp).toBe('string');
  });

  it('GET /docs-json exposes the OpenAPI specification including health and bearer auth', async () => {
    const server = app.getHttpServer() as Server;
    const response = await request(server).get(`/${SWAGGER_JSON_PATH}`).expect(200);

    expect(response.body.info).toMatchObject({
      title: 'FutAtlas API',
      version: '1.0.0',
    });
    expect(response.body.paths).toHaveProperty('/api/v1/health');
    expect(response.body.components?.securitySchemes).toHaveProperty('bearer');
  });

  it('normalizes unknown routes into the shared ApiErrorResponse contract', async () => {
    const server = app.getHttpServer() as Server;
    const response = await request(server).get('/api/v1/does-not-exist').expect(404);

    expect(response.body).toMatchObject({
      code: 'NOT_FOUND',
      message: expect.any(String),
    });
  });
});
