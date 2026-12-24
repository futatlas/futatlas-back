import type { CookieOptions, Request, Response } from 'express';

export const REFRESH_TOKEN_COOKIE_NAME = 'futatlas_refresh_token';
const REFRESH_COOKIE_PATH = '/api/v1/auth';

export class AuthCookieHelper {
  constructor(private readonly isProductionEnvironment: boolean) {}

  attachRefreshTokenCookie(response: Response, rawRefreshToken: string, expiresAt: Date): void {
    response.cookie(REFRESH_TOKEN_COOKIE_NAME, rawRefreshToken, {
      ...this.buildBaseCookieOptions(),
      expires: expiresAt,
    });
  }

  clearRefreshTokenCookie(response: Response): void {
    response.clearCookie(REFRESH_TOKEN_COOKIE_NAME, this.buildBaseCookieOptions());
  }

  extractRefreshToken(request: Request, fallbackBodyToken?: string): string {
    const cookieToken = this.readRefreshTokenCookie(request);
    return cookieToken ?? fallbackBodyToken ?? '';
  }

  private readRefreshTokenCookie(request: Request): string | undefined {
    const parsedCookies = request.cookies as Record<string, unknown> | undefined;
    const rawCookieValue = parsedCookies?.[REFRESH_TOKEN_COOKIE_NAME];

    return typeof rawCookieValue === 'string' && rawCookieValue.trim().length > 0
      ? rawCookieValue
      : undefined;
  }

  private buildBaseCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.isProductionEnvironment,
      path: REFRESH_COOKIE_PATH,
    };
  }
}
