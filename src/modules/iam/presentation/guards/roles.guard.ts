import type { UserRole } from '@futatlas/libs/contracts';
import {
  ForbiddenException,
  Inject,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRED_ROLES_METADATA_KEY } from '../decorators/roles.decorator.js';
import { AuthenticatedHttpRequest } from '../decorators/authenticated-user.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(executionContext: ExecutionContext): boolean {
    const requiredRoles = this.resolveRequiredRoles(executionContext);
    if (requiredRoles.length === 0) {
      return true;
    }

    const httpRequest = executionContext.switchToHttp().getRequest<AuthenticatedHttpRequest>();
    const authenticatedUser = httpRequest.authenticatedUser;

    if (!authenticatedUser || !requiredRoles.includes(authenticatedUser.role)) {
      throw new ForbiddenException({
        code: 'IAM_FORBIDDEN',
        message: 'Insufficient permissions to access this resource',
      });
    }

    return true;
  }

  private resolveRequiredRoles(executionContext: ExecutionContext): UserRole[] {
    const metadataRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      REQUIRED_ROLES_METADATA_KEY,
      [executionContext.getHandler(), executionContext.getClass()],
    );

    return metadataRoles ?? [];
  }
}
