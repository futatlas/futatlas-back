import type { TokenService } from '@modules/iam/domain/services/token.service.js';

import { TOKEN_SERVICE } from '@modules/iam/iam.tokens.js';
import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { AuthenticatedHttpRequest } from '../decorators/authenticated-user.js';

const BEARER_SCHEME_PREFIX = 'Bearer ';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(@Inject(TOKEN_SERVICE) private readonly tokenService: TokenService) {}

  async canActivate(executionContenxt: ExecutionContext): Promise<boolean> {
    const httpRequest = executionContenxt.switchToHttp().getRequest<AuthenticatedHttpRequest>();
    const bearerToken = this.extractBearerToken(httpRequest.headers.authorization);

    if (!bearerToken) {
      throw this.createUnauthorizedException();
    }

    const verifiedPayload = await this.tokenService.verifyAccessToken(bearerToken);
    if (!verifiedPayload) {
      throw this.createUnauthorizedException();
    }

    httpRequest.authenticatedUser = {
      userId: verifiedPayload.sub,
      email: verifiedPayload.email,
      role: verifiedPayload.role,
    };

    return true;
  }

  private extractBearerToken(authorizationHeader?: string): string | null {
    if (!authorizationHeader?.startsWith(BEARER_SCHEME_PREFIX)) {
      return null;
    }

    const extractedToken = authorizationHeader.slice(BEARER_SCHEME_PREFIX.length).trim();
    return extractedToken.length > 0 ? extractedToken : null;
  }

  private createUnauthorizedException(): UnauthorizedException {
    return new UnauthorizedException({
      code: 'IAM_UNAUTHORIZED',
      message: 'Valid bearer access token is required',
    });
  }
}
