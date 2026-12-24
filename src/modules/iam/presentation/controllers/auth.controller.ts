import { AuthenticateLocalUseCase } from '@modules/iam/application/use-cases/authenticate-local.use-case.js';
import { RefreshSessionUseCase } from '@modules/iam/application/use-cases/refresh-session.use-case.js';
import { RegisterLocalUseCase } from '@modules/iam/application/use-cases/register-local.use-case.js';
import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthCookieHelper } from '../helpers/auth-cookie.helper.js';
import { ZodValidationPipe } from '@shared/http/zod-validation.pipe.js';
import {
  loginLocalSchema,
  refreshTokenRequestSchema,
  registerLocalSchema,
  type AuthTokensResponse,
  type LoginLocalPayload,
  type RefreshTokenRequest,
  type RegisterLocalPayload,
} from '@futatlas/libs/contracts';
import { unwrapEither } from '@shared/http/either-http.mapper.js';
import type { AuthSessionResult } from '@modules/iam/domain/services/auth-session.service.js';
import { UserHttpPresenter } from '../presenters/user-http.presenter.js';
import type { Request, Response } from 'express';
import { RevokeSessionUseCase } from '@modules/iam/application/use-cases/revoke-session.use-case.js';

interface RequestClientMetadata {
  readonly userAgent: string | null;
  readonly ipAddress: string | null;
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(RegisterLocalUseCase)
    private readonly registerLocal: RegisterLocalUseCase,
    @Inject(AuthenticateLocalUseCase)
    private readonly authenticateLocal: AuthenticateLocalUseCase,
    @Inject(RefreshSessionUseCase)
    private readonly refreshSession: RefreshSessionUseCase,
    @Inject(RevokeSessionUseCase)
    private readonly revokeSession: RevokeSessionUseCase,
    @Inject(AuthCookieHelper)
    private readonly authCookieHelper: AuthCookieHelper,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new local user account' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Account create and session issued' })
  async register(
    @Body(new ZodValidationPipe(registerLocalSchema)) payload: RegisterLocalPayload,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthTokensResponse> {
    const clientMetadata = this.extractClientMetadata(request);
    const register = await this.registerLocal.execute({
      email: payload.email,
      displayName: payload.displayName,
      password: payload.password,
      preferredLocale: payload.preferredLocale,
      ...clientMetadata,
    });

    return this.finalizeSessionResponse(response, unwrapEither(register));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with local email and password' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated and session issued' })
  async login(
    @Body(new ZodValidationPipe(loginLocalSchema)) payload: LoginLocalPayload,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthTokensResponse> {
    const clientMetadata = this.extractClientMetadata(request);
    const authentication = await this.authenticateLocal.execute({
      email: payload.email,
      password: payload.password,
      ...clientMetadata,
    });

    return this.finalizeSessionResponse(response, unwrapEither(authentication));
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a new access token' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session rotated successfully' })
  async refresh(
    @Body(new ZodValidationPipe(refreshTokenRequestSchema)) payload: RefreshTokenRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthTokensResponse> {
    const clientMetadata = this.extractClientMetadata(request);
    const rawRefreshToken = this.authCookieHelper.extractRefreshToken(
      request,
      payload.refreshToken,
    );

    const refreshSession = await this.refreshSession.execute({
      rawRefreshToken,
      ...clientMetadata,
    });

    return this.finalizeSessionResponse(response, unwrapEither(refreshSession));
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke current refresh token and clear session cookie' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Session revoked' })
  async logout(
    @Body(new ZodValidationPipe(refreshTokenRequestSchema)) payload: RefreshTokenRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const rawRefreshToken = this.authCookieHelper.extractRefreshToken(
      request,
      payload?.refreshToken,
    );

    const revokeSession = await this.revokeSession.execute({ rawRefreshToken });
    unwrapEither(revokeSession);

    this.authCookieHelper.clearRefreshTokenCookie(response);
  }

  private finalizeSessionResponse(
    response: Response,
    authSession: AuthSessionResult,
  ): AuthTokensResponse {
    this.authCookieHelper.attachRefreshTokenCookie(
      response,
      authSession.refreshToken,
      authSession.refreshTokenExpiresAt,
    );

    return UserHttpPresenter.toAuthTokensResponse(authSession);
  }

  private extractClientMetadata(request: Request): RequestClientMetadata {
    const userAgentHeader = request.headers['user-agent'];

    return {
      userAgent: typeof userAgentHeader === 'string' ? userAgentHeader : null,
      ipAddress: request.ip ?? null,
    };
  }
}
