import {
  type AuthTokensResponse,
  type RefreshTokenRequest,
  refreshTokenRequestSchema,
} from '@futatlas/libs/contracts';
import { RefreshSessionUseCase } from '@modules/iam/application/use-cases/refresh-session.use-case.js';
import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { unwrapEither } from '@shared/http/either-http.mapper.js';
import { extractRequestClientMetadata } from '@shared/http/request-client-metadata.js';
import { ZodValidationPipe } from '@shared/http/zod-validation.pipe.js';
import type { Request, Response } from 'express';
import { AuthCookieHelper } from '../helpers/auth-cookie.helper.js';
import { AuthSessionResponseHelper } from '../helpers/auth-session-response.helper.js';

@ApiTags('Auth')
@Controller('auth')
export class RefreshSessionController {
  constructor(
    @Inject(RefreshSessionUseCase)
    private readonly refreshSessionUseCase: RefreshSessionUseCase,
    @Inject(AuthCookieHelper)
    private readonly authCookieHelper: AuthCookieHelper,
    @Inject(AuthSessionResponseHelper)
    private readonly authSessionResponseHelper: AuthSessionResponseHelper,
  ) {}

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a new access token' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session rotated successfully' })
  async handle(
    @Body(new ZodValidationPipe(refreshTokenRequestSchema)) payload: RefreshTokenRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthTokensResponse> {
    const clientMetadata = extractRequestClientMetadata(request);
    const rawRefreshToken = this.authCookieHelper.extractRefreshToken(
      request,
      payload.refreshToken,
    );

    const refreshResult = await this.refreshSessionUseCase.execute({
      rawRefreshToken,
      ...clientMetadata,
    });

    return this.authSessionResponseHelper.finalizeSession(response, unwrapEither(refreshResult));
  }
}
