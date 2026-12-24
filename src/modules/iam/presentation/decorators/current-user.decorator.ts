import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedHttpRequest, AuthenticatedUser } from './authenticated-user.js';

export const CurrentUser = createParamDecorator(
  (_unusedData: unknown, executionContext: ExecutionContext): AuthenticatedUser | undefined => {
    const httpRequest = executionContext.switchToHttp().getRequest<AuthenticatedHttpRequest>();
    return httpRequest.authenticatedUser;
  },
);
