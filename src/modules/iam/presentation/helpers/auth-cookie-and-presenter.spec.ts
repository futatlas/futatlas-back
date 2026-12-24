import { User } from '@modules/iam/domain/entities/user.entity.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';
import {
  AuthCookieHelper,
  REFRESH_TOKEN_COOKIE_NAME,
} from '@modules/iam/presentation/helpers/auth-cookie.helper.js';
import { UserHttpPresenter } from '@modules/iam/presentation/presenters/user-http.presenter.js';
import type { Request, Response } from 'express';
import { AuthSessionResponseHelper } from './auth-session-response.helper.js';

describe('AuthCookieHelper', () => {
  it('attaches and clears the HttpOnly refresh cookie with environment-aware secure flag', () => {
    const cookieCalls: unknown[][] = [];
    const clearCookieCalls: unknown[][] = [];
    const mockResponse = {
      cookie: (...argumentsList: unknown[]) => cookieCalls.push(argumentsList),
      clearCookie: (...argumentsList: unknown[]) => clearCookieCalls.push(argumentsList),
    } as unknown as Response;

    const productionCookieHelper = new AuthCookieHelper(true);
    const expiresAt = new Date('2026-12-30T12:00:00.000Z');

    productionCookieHelper.attachRefreshTokenCookie(mockResponse, 'raw-refresh', expiresAt);
    productionCookieHelper.clearRefreshTokenCookie(mockResponse);

    expect(cookieCalls[0]).toEqual([
      REFRESH_TOKEN_COOKIE_NAME,
      'raw-refresh',
      {
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/api/v1/auth',
        expires: expiresAt,
      },
    ]);
    expect(clearCookieCalls[0]).toEqual([
      REFRESH_TOKEN_COOKIE_NAME,
      {
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/api/v1/auth',
      },
    ]);
  });

  it('prefers the refresh cookie over body fallback and returns empty string when absent', () => {
    const cookieHelper = new AuthCookieHelper(false);

    const requestWithCookie = {
      cookies: { [REFRESH_TOKEN_COOKIE_NAME]: 'cookie-token' },
    } as unknown as Request;
    const requestWithoutCookie = { cookies: {} } as unknown as Request;

    expect(cookieHelper.extractRefreshToken(requestWithCookie, 'body-token')).toBe('cookie-token');
    expect(cookieHelper.extractRefreshToken(requestWithoutCookie, 'body-token')).toBe('body-token');
    expect(cookieHelper.extractRefreshToken(requestWithoutCookie)).toBe('');
  });
});

describe('UserHttpPresenter', () => {
  it('maps domain User and AuthSessionResult to AuthTokensResponse', () => {
    const emailResult = Email.create('presenter@futatlas.dev');
    if (emailResult.isLeft()) {
      throw emailResult.value;
    }

    const createdAt = new Date('2026-12-23T12:00:00.000Z');
    const userResult = User.create({
      email: emailResult.value,
      displayName: 'Presenter User',
      createdAt,
    });
    if (userResult.isLeft()) {
      throw userResult.value;
    }

    const authResponse = UserHttpPresenter.toAuthTokensResponse({
      accessToken: 'jwt-token',
      expiresInSeconds: 900,
      refreshToken: 'hidden-refresh-token',
      refreshTokenExpiresAt: new Date('2026-12-30T12:00:00.000Z'),
      user: userResult.value,
    });

    expect(authResponse).toEqual({
      accessToken: 'jwt-token',
      expiresInSeconds: 900,
      user: {
        id: userResult.value.id.toString(),
        email: 'presenter@futatlas.dev',
        displayName: 'Presenter User',
        avatarUrl: null,
        role: 'USER',
        preferredLocale: 'en',
        isActive: true,
        createdAt: '2026-12-23T12:00:00.000Z',
      },
    });
  });
});

describe('AuthSessionResponseHelper', () => {
  it('attaches the refresh cookie and returns the mapped AuthTokensResponse', () => {
    const cookieCalls: unknown[][] = [];
    const mockResponse = {
      cookie: (...argumentsList: unknown[]) => cookieCalls.push(argumentsList),
    } as unknown as Response;

    const emailResult = Email.create('helper@futatlas.dev');
    if (emailResult.isLeft()) {
      throw emailResult.value;
    }

    const createdAt = new Date('2026-12-23T12:00:00.000Z');
    const userResult = User.create({
      email: emailResult.value,
      displayName: 'Helper User',
      createdAt,
    });
    if (userResult.isLeft()) {
      throw userResult.value;
    }

    const cookieHelper = new AuthCookieHelper(false);
    const sessionResponseHelper = new AuthSessionResponseHelper(cookieHelper);
    const refreshExpiresAt = new Date('2026-12-30T12:00:00.000Z');

    const responseBody = sessionResponseHelper.finalizeSession(mockResponse, {
      accessToken: 'signed-jwt',
      expiresInSeconds: 900,
      refreshToken: 'raw-refresh',
      refreshTokenExpiresAt: refreshExpiresAt,
      user: userResult.value,
    });

    expect(cookieCalls).toHaveLength(1);
    expect(cookieCalls[0]?.[0]).toBe(REFRESH_TOKEN_COOKIE_NAME);
    expect(cookieCalls[0]?.[1]).toBe('raw-refresh');
    expect(responseBody.accessToken).toBe('signed-jwt');
    expect(responseBody.user.email).toBe('helper@futatlas.dev');
  });
});
