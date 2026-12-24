import { authTokensResponseSchema } from '@futatlas/libs/contracts';
import type { AuthenticatedUser } from '@modules/iam/presentation/decorators/authenticated-user.js';
import { CurrentUser } from '@modules/iam/presentation/decorators/current-user.decorator.js';
import { Roles } from '@modules/iam/presentation/decorators/roles.decorator.js';
import { JwtAuthGuard } from '@modules/iam/presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from '@modules/iam/presentation/guards/roles.guard.js';
import { REFRESH_TOKEN_COOKIE_NAME } from '@modules/iam/presentation/helpers/auth-cookie.helper.js';
import { Controller, Get, type INestApplication, UseGuards } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '@shared/database/prisma.service.js';
import { GlobalExceptionFilter } from '@shared/http/global-exception.filter.js';
import { createTestPrismaService } from '@test/helpers/create-test-prisma.service.js';
import {
  createEphemeralTestDatabase,
  type EphemeralTestDatabase,
} from '@test/helpers/ephemeral-database.js';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../../../../app.module.js';
import { IamModule } from '@modules/iam/iam.module.js';

@Controller('test-rbac')
class TestRbacController {
  @Get('authenticated')
  @UseGuards(JwtAuthGuard)
  getAuthenticatedIdentity(@CurrentUser() authenticatedUser: AuthenticatedUser) {
    return authenticatedUser;
  }

  @Get('admin-only')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  getAdminResource(@CurrentUser() authenticatedUser: AuthenticatedUser) {
    return { grantedTo: authenticatedUser.email };
  }
}

function extractRefreshCookiePair(setCookieHeaders: string | string[] | undefined): string {
  const headerList = Array.isArray(setCookieHeaders)
    ? setCookieHeaders
    : setCookieHeaders
      ? [setCookieHeaders]
      : [];

  const refreshCookieHeader = headerList.find((headerValue) =>
    headerValue.startsWith(`${REFRESH_TOKEN_COOKIE_NAME}=`),
  );

  if (!refreshCookieHeader) {
    throw new Error('Expected refresh token Set-Cookie header to be present');
  }

  return refreshCookieHeader.split(';')[0] ?? '';
}

describe('IAM Auth & RBAC HTTP (E2E)', () => {
  let testDatabase: EphemeralTestDatabase | undefined;
  let prismaService: PrismaService | undefined;
  let nestApplication: INestApplication | undefined;

  beforeAll(async () => {
    testDatabase = await createEphemeralTestDatabase();
    prismaService = createTestPrismaService(testDatabase.databaseUrl);
    await prismaService.$connect();

    const testingModule = await Test.createTestingModule({
      imports: [AppModule, IamModule],
      controllers: [TestRbacController],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaService)
      .compile();

    nestApplication = testingModule.createNestApplication();
    nestApplication.setGlobalPrefix('api/v1');
    nestApplication.use(cookieParser());
    nestApplication.useGlobalFilters(new GlobalExceptionFilter());
    await nestApplication.init();
  });

  afterAll(async () => {
    await nestApplication?.close();
    await prismaService?.$disconnect();
    await testDatabase?.cleanup();
  });

  beforeEach(async () => {
    await prismaService?.refreshToken.deleteMany();
    await prismaService?.user.deleteMany();
  });

  it('registers a local user, sets HttpOnly refresh cookie, and rejects duplicate email', async () => {
    const httpServer = nestApplication?.getHttpServer();

    const registerResponse = await request(httpServer)
      .post('/api/v1/auth/register')
      .send({
        email: '  Scout@FutAtlas.DEV  ',
        displayName: 'Tactical Scout',
        password: 'StrongPassword#2026',
        preferredLocale: 'pt-BR',
      })
      .expect(201);

    const parsedBody = authTokensResponseSchema.parse(registerResponse.body);
    expect(parsedBody.user.email).toBe('scout@futatlas.dev');
    expect(parsedBody.user.role).toBe('USER');
    expect(parsedBody.user.preferredLocale).toBe('pt-BR');

    const setCookieHeaders = registerResponse.headers['set-cookie'];
    expect(String(setCookieHeaders)).toContain(`${REFRESH_TOKEN_COOKIE_NAME}=`);
    expect(String(setCookieHeaders)).toContain('HttpOnly');

    const duplicateResponse = await request(httpServer)
      .post('/api/v1/auth/register')
      .send({
        email: 'scout@futatlas.dev',
        displayName: 'Another Scout',
        password: 'StrongPassword#2026',
      })
      .expect(409);

    expect(duplicateResponse.body.code).toBe('IAM_EMAIL_ALREADY_IN_USE');
  });

  it('authenticates local user, rotates refresh token via cookie, detects reuse, and revokes on logout', async () => {
    const httpServer = nestApplication?.getHttpServer();

    await request(httpServer)
      .post('/api/v1/auth/register')
      .send({
        email: 'coach@futatlas.dev',
        displayName: 'Head Coach',
        password: 'StrongPassword#2026',
      })
      .expect(201);

    const wrongPasswordResponse = await request(httpServer)
      .post('/api/v1/auth/login')
      .send({
        email: 'coach@futatlas.dev',
        password: 'WrongPassword#2026',
      })
      .expect(401);
    expect(wrongPasswordResponse.body.code).toBe('IAM_INVALID_CREDENTIALS');

    const loginResponse = await request(httpServer)
      .post('/api/v1/auth/login')
      .send({
        email: 'coach@futatlas.dev',
        password: 'StrongPassword#2026',
      })
      .expect(200);

    const firstCookiePair = extractRefreshCookiePair(loginResponse.headers['set-cookie']);

    const firstRefreshResponse = await request(httpServer)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [firstCookiePair])
      .send({})
      .expect(200);

    const rotatedCookiePair = extractRefreshCookiePair(firstRefreshResponse.headers['set-cookie']);
    expect(rotatedCookiePair).not.toBe(firstCookiePair);

    const replayResponse = await request(httpServer)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [firstCookiePair])
      .send({})
      .expect(401);
    expect(replayResponse.body.code).toBe('IAM_REFRESH_TOKEN_REUSE_DETECTED');

    await request(httpServer)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [rotatedCookiePair])
      .send({})
      .expect(401);

    const secondLoginResponse = await request(httpServer)
      .post('/api/v1/auth/login')
      .send({
        email: 'coach@futatlas.dev',
        password: 'StrongPassword#2026',
      })
      .expect(200);

    const freshCookiePair = extractRefreshCookiePair(secondLoginResponse.headers['set-cookie']);

    await request(httpServer)
      .post('/api/v1/auth/logout')
      .set('Cookie', [freshCookiePair])
      .send({})
      .expect(204);

    await request(httpServer)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [freshCookiePair])
      .send({})
      .expect(401);
  });

  it('enforces JwtAuthGuard, @CurrentUser, and RolesGuard across protected routes', async () => {
    const httpServer = nestApplication?.getHttpServer();

    await request(httpServer).get('/api/v1/test-rbac/authenticated').expect(401);

    const registerResponse = await request(httpServer)
      .post('/api/v1/auth/register')
      .send({
        email: 'member@futatlas.dev',
        displayName: 'Regular Member',
        password: 'StrongPassword#2026',
      })
      .expect(201);

    const userAccessToken = registerResponse.body.accessToken as string;

    const identityResponse = await request(httpServer)
      .get('/api/v1/test-rbac/authenticated')
      .set('Authorization', `Bearer ${userAccessToken}`)
      .expect(200);

    expect(identityResponse.body).toEqual({
      userId: registerResponse.body.user.id,
      email: 'member@futatlas.dev',
      role: 'USER',
    });

    const forbiddenResponse = await request(httpServer)
      .get('/api/v1/test-rbac/admin-only')
      .set('Authorization', `Bearer ${userAccessToken}`)
      .expect(403);
    expect(forbiddenResponse.body.code).toBe('IAM_FORBIDDEN');

    await prismaService?.user.update({
      where: { email: 'member@futatlas.dev' },
      data: { role: 'ADMIN' },
    });

    const adminLoginResponse = await request(httpServer)
      .post('/api/v1/auth/login')
      .send({
        email: 'member@futatlas.dev',
        password: 'StrongPassword#2026',
      })
      .expect(200);

    const adminAccessToken = adminLoginResponse.body.accessToken as string;

    const adminResourceResponse = await request(httpServer)
      .get('/api/v1/test-rbac/admin-only')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(adminResourceResponse.body).toEqual({
      grantedTo: 'member@futatlas.dev',
    });
  });
});
