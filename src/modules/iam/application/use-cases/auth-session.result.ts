import type { User } from '@modules/iam/domain/entities/user.entity.js';

export interface AuthSessionResult {
  readonly accessToken: string;
  readonly expiresInSeconds: number;
  readonly refreshToken: string;
  readonly refreshTokenExpiresAt: Date;
  readonly user: User;
}
