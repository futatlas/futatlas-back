import { type RefreshTokenRequest, refreshTokenRequestSchema } from '@futatlas/libs/contracts';
import { RevokeSessionUseCase } from '@modules/iam/application/use-cases/revoke-session.use-case.js';
import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { unwrapEither } from '@shared/http/either-http.mapper.js';
import { ZodValidationPipe } from '@shared/http/zod-validation.pipe.js';
import type { Request, Response } from 'express';
import { AuthCookieHelper } from '../helpers/auth-cookie.helper.js';

@ApiTags('Auth')
@Controller('auth')
export class RevokeSessionController {
  constructor(
    @Inject(RevokeSessionUseCase)
    private readonly revokeSessionUseCase: RevokeSessionUseCase,
    @Inject(AuthCookieHelper)
    private readonly authCookieHelper: AuthCookieHelper,
  ) {}

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke current refresh token and clear session cookie' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Session revoked' })
  async handle(
    @Body(new ZodValidationPipe(refreshTokenRequestSchema)) payload: RefreshTokenRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const rawRefreshToken = this.authCookieHelper.extractRefreshToken(
      request,
      payload?.refreshToken,
    );

    const revokeResult = await this.revokeSessionUseCase.execute({ rawRefreshToken });
    unwrapEither(revokeResult);

    this.authCookieHelper.clearRefreshTokenCookie(response);
  }
}
