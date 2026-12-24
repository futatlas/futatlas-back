import type { AuthTokensResponse, UserProfile } from '@futatlas/libs/contracts';
import type { User } from '@modules/iam/domain/entities/user.entity.js';
import type { AuthSessionResult } from '@modules/iam/domain/services/auth-session.service.js';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class UserHttpPresenter {
  static toProfile(user: User): UserProfile {
    return {
      id: user.id.toString(),
      email: user.email.toString(),
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      preferredLocale: user.preferredLocale,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
    };
  }

  static toAuthTokensResponse(authSession: AuthSessionResult): AuthTokensResponse {
    return {
      accessToken: authSession.accessToken,
      expiresInSeconds: authSession.expiresInSeconds,
      user: UserHttpPresenter.toProfile(authSession.user),
    };
  }
}
