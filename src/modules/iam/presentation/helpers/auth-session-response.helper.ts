import type { AuthTokensResponse } from '@futatlas/libs/contracts';
import type { AuthSessionResult } from '@modules/iam/domain/services/auth-session.service.js';
import { Inject, Injectable } from '@nestjs/common';
import type { Response } from 'express';
import { UserHttpPresenter } from '../presenters/user-http.presenter.js';
import { AuthCookieHelper } from './auth-cookie.helper.js';

@Injectable()
export class AuthSessionResponseHelper {
  constructor(
    @Inject(AuthCookieHelper)
    private readonly authCookieHelper: AuthCookieHelper,
  ) {}

  finalizeSession(response: Response, authSession: AuthSessionResult): AuthTokensResponse {
    this.authCookieHelper.attachRefreshTokenCookie(
      response,
      authSession.refreshToken,
      authSession.refreshTokenExpiresAt,
    );

    return UserHttpPresenter.toAuthTokensResponse(authSession);
  }
}
