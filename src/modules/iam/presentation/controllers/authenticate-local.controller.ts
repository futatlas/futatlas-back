import {
  type AuthTokensResponse,
  type LoginLocalPayload,
  loginLocalSchema,
} from '@futatlas/libs/contracts';
import { AuthenticateLocalUseCase } from '@modules/iam/application/use-cases/authenticate-local.use-case.js';
import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { unwrapEither } from '@shared/http/either-http.mapper.js';
import { extractRequestClientMetadata } from '@shared/http/request-client-metadata.js';
import { ZodValidationPipe } from '@shared/http/zod-validation.pipe.js';
import type { Request, Response } from 'express';
import { AuthSessionResponseHelper } from '../helpers/auth-session-response.helper.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthenticateLocalController {
  constructor(
    @Inject(AuthenticateLocalUseCase)
    private readonly authenticateLocalUseCase: AuthenticateLocalUseCase,
    @Inject(AuthSessionResponseHelper)
    private readonly authSessionResponseHelper: AuthSessionResponseHelper,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with local email and password' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated and session issued' })
  async handle(
    @Body(new ZodValidationPipe(loginLocalSchema)) payload: LoginLocalPayload,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthTokensResponse> {
    const clientMetadata = extractRequestClientMetadata(request);
    const authenticationResult = await this.authenticateLocalUseCase.execute({
      email: payload.email,
      password: payload.password,
      ...clientMetadata,
    });

    return this.authSessionResponseHelper.finalizeSession(
      response,
      unwrapEither(authenticationResult),
    );
  }
}
