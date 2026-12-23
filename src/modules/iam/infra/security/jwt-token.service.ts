import { userRoleSchema } from '@futatlas/libs/contracts';
import type {
  AccessTokenPayload,
  GeneratedRefreshToken,
  SignedAccessToken,
  TokenService,
} from '@modules/iam/domain/services/token.service.js';
import { jwtVerify, SignJWT, type JWTPayload } from 'jose';
import { createHash, randomBytes } from 'node:crypto';

const JWT_SIGNING_ALGORITHM = 'HS256';
const JWT_ISSUER = 'futatlas-api';
const REFRESH_TOKEN_BYTE_LENGTH = 48;

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000; // 1 day in milliseconds

export interface JwtTokenServiceConfig {
  readonly jwtSecret: string;
  readonly accessTokenTtlSeconds: number;
  readonly refreshTokenTtlDays: number;
}

export class JwtTokenService implements TokenService {
  private readonly encodedSecretKey: Uint8Array;
  private readonly accessTokenTtlSeconds: number;
  private readonly refreshTokenTtlMs: number;

  constructor(config: JwtTokenServiceConfig) {
    this.encodedSecretKey = new TextEncoder().encode(config.jwtSecret);
    this.accessTokenTtlSeconds = config.accessTokenTtlSeconds;
    this.refreshTokenTtlMs = config.refreshTokenTtlDays * MILLISECONDS_PER_DAY;
  }

  async signAccessToken(payload: AccessTokenPayload): Promise<SignedAccessToken> {
    const signedJwt = await new SignJWT({
      email: payload.email,
      role: payload.role,
    })
      .setProtectedHeader({ alg: JWT_SIGNING_ALGORITHM })
      .setSubject(payload.sub)
      .setIssuer(JWT_ISSUER)
      .setIssuedAt()
      .setExpirationTime(`${this.accessTokenTtlSeconds}s`)
      .sign(this.encodedSecretKey);

    return {
      token: signedJwt,
      expiresInSeconds: this.accessTokenTtlSeconds,
    };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
    try {
      const verificationResult = await jwtVerify(token, this.encodedSecretKey, {
        issuer: JWT_ISSUER,
        algorithms: [JWT_SIGNING_ALGORITHM],
      });

      return this.extractAccessTokenPayload(verificationResult.payload);
    } catch {
      return null;
    }
  }

  generateRefreshToken(issuedAt = new Date()): GeneratedRefreshToken {
    const rawRefreshToken = randomBytes(REFRESH_TOKEN_BYTE_LENGTH).toString('base64url');
    const expiresAt = new Date(issuedAt.getTime() + this.refreshTokenTtlMs);

    return {
      rawToken: rawRefreshToken,
      tokenHash: this.hashRefreshToken(rawRefreshToken),
      expiresAt,
    };
  }

  hashRefreshToken(rawRefreshToken: string): string {
    return createHash('sha256').update(rawRefreshToken).digest('hex');
  }

  private extractAccessTokenPayload(jwtPayload: JWTPayload): AccessTokenPayload | null {
    const subject = jwtPayload.sub;
    const emailClaim = jwtPayload['email'];
    const parsedRole = userRoleSchema.safeParse(jwtPayload['role']);

    if (typeof subject !== 'string' || typeof emailClaim !== 'string' || !parsedRole.success) {
      return null;
    }

    return {
      sub: subject,
      email: emailClaim,
      role: parsedRole.data,
    };
  }
}
