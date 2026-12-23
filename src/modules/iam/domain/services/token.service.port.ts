import type { UserRole } from '@futatlas/libs/contracts';

export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');

export interface AccessTokenPayload {
  readonly sub: string;
  readonly email: string;
  readonly role: UserRole;
}

export interface SignedAccessToken {
  readonly token: string;
  readonly expiresInSeconds: number;
}

export interface GeneratedRefreshToken {
  readonly rawToken: string;
  readonly tokenHash: string;
  readonly expiresAt: Date;
}

export interface TokenService {
  signAccessToken(payload: AccessTokenPayload): Promise<SignedAccessToken>;
  verifyAccessToken(token: string): Promise<AccessTokenPayload | null>;
  generateRefreshToken(now?: Date): GeneratedRefreshToken;
  hashRefreshToken(rawToken: string): string;
}
