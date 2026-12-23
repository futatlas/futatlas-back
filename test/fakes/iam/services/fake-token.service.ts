import type {
  AccessTokenPayload,
  GeneratedRefreshToken,
  SignedAccessToken,
  TokenService,
} from '@modules/iam/domain/services/token.service.port.js';

const DEFAULT_ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes in seconds
const DEFAULT_REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

export class FakeTokenService implements TokenService {
  private counter = 0;
  private readonly issuedAccessTokens = new Map<string, AccessTokenPayload>();

  constructor(
    private readonly accessTtlSeconds = DEFAULT_ACCESS_TTL_SECONDS,
    private readonly refreshTtlMs = DEFAULT_REFRESH_TTL_MS,
  ) {}

  async signAccessToken(payload: AccessTokenPayload): Promise<SignedAccessToken> {
    const token = `access-${++this.counter}-${payload.sub}`;
    this.issuedAccessTokens.set(token, payload);

    return {
      token,
      expiresInSeconds: this.accessTtlSeconds,
    };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
    return this.issuedAccessTokens.get(token) ?? null;
  }

  hashRefreshToken(rawToken: string): string {
    return `hash:${rawToken}`;
  }

  generateRefreshToken(now: Date = new Date()): GeneratedRefreshToken {
    const rawToken = `refresh-raw-${++this.counter}`;

    return {
      rawToken,
      tokenHash: this.hashRefreshToken(rawToken),
      expiresAt: new Date(now.getTime() + this.refreshTtlMs),
    };
  }
}
