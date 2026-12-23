import { JwtTokenService } from '@modules/iam/infra/security/jwt-token.service.js';
import { SignJWT } from 'jose';

const TEST_JWT_SECRET = 'test-jwt-secret-key-with-more-than-32-characters';
const ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes in seconds
const REFRESH_TTL_DAYS = 7;

describe('JwtTokenService', () => {
  const tokenService = new JwtTokenService({
    jwtSecret: TEST_JWT_SECRET,
    accessTokenTtlSeconds: ACCESS_TTL_SECONDS,
    refreshTokenTtlDays: REFRESH_TTL_DAYS,
  });

  it('signs and verifies a valid access token', async () => {
    const signedToken = await tokenService.signAccessToken({
      sub: '550e8400-e29b-41d4-a716-446655440000',
      email: 'coach@futatlas.dev',
      role: 'ADMIN',
    });

    expect(signedToken.expiresInSeconds).toBe(ACCESS_TTL_SECONDS);

    const verifiedPayload = await tokenService.verifyAccessToken(signedToken.token);
    expect(verifiedPayload).toEqual({
      sub: '550e8400-e29b-41d4-a716-446655440000',
      email: 'coach@futatlas.dev',
      role: 'ADMIN',
    });
  });

  it('returns null for tampered tokens, tokens signed with another secret, or invalid claims', async () => {
    const differentSecretService = new JwtTokenService({
      jwtSecret: 'another-jwt-secret-key-with-more-than-32-characters',
      accessTokenTtlSeconds: ACCESS_TTL_SECONDS,
      refreshTokenTtlDays: REFRESH_TTL_DAYS,
    });

    const foreignToken = await differentSecretService.signAccessToken({
      sub: '550e8400-e29b-41d4-a716-446655440000',
      email: 'coach@futatlas.dev',
      role: 'USER',
    });

    const malformedClaimsToken = await new SignJWT({ email: 'coach@futatlas.dev', role: 'INVALID' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('550e8400-e29b-41d4-a716-446655440000')
      .setIssuer('futatlas-api')
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode(TEST_JWT_SECRET));

    expect(await tokenService.verifyAccessToken('not-a-jwt')).toBeNull();
    expect(await tokenService.verifyAccessToken(foreignToken.token)).toBeNull();
    expect(await tokenService.verifyAccessToken(malformedClaimsToken)).toBeNull();
  });

  it('generates opaque refresh tokens with deterministic SHA-256 hash and configured TTL', () => {
    const issuedAt = new Date('2026-12-23T12:00:00.000Z');
    const firstGeneratedToken = tokenService.generateRefreshToken(issuedAt);
    const secondGeneratedToken = tokenService.generateRefreshToken(issuedAt);

    const expectedExpiresAt = new Date('2026-12-30T12:00:00.000Z');

    expect(firstGeneratedToken.rawToken).not.toBe(secondGeneratedToken.rawToken);
    expect(firstGeneratedToken.tokenHash).toBe(
      tokenService.hashRefreshToken(firstGeneratedToken.rawToken),
    );
    expect(firstGeneratedToken.expiresAt).toEqual(expectedExpiresAt);
  });
});
