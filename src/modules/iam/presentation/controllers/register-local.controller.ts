import {
  type AuthTokensResponse,
  type RegisterLocalPayload,
  registerLocalSchema,
} from '@futatlas/libs/contracts';
import { RegisterLocalUseCase } from '@modules/iam/application/use-cases/register-local.use-case.js';
import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { unwrapEither } from '@shared/http/either-http.mapper.js';
import { extractRequestClientMetadata } from '@shared/http/request-client-metadata.js';
import { ZodValidationPipe } from '@shared/http/zod-validation.pipe.js';
import type { Request, Response } from 'express';
import { AuthSessionResponseHelper } from '../helpers/auth-session-response.helper.js';

@ApiTags('Auth')
@Controller('auth')
export class RegisterLocalController {
  constructor(
    @Inject(RegisterLocalUseCase)
    private readonly registerLocalUseCase: RegisterLocalUseCase,
    @Inject(AuthSessionResponseHelper)
    private readonly authSessionResponseHelper: AuthSessionResponseHelper,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new local user account' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Account created and session issued' })
  async handle(
    @Body(new ZodValidationPipe(registerLocalSchema)) payload: RegisterLocalPayload,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthTokensResponse> {
    const clientMetadata = extractRequestClientMetadata(request);
    const registerResult = await this.registerLocalUseCase.execute({
      email: payload.email,
      displayName: payload.displayName,
      password: payload.password,
      preferredLocale: payload.preferredLocale,
      ...clientMetadata,
    });

    return this.authSessionResponseHelper.finalizeSession(response, unwrapEither(registerResult));
  }
}
