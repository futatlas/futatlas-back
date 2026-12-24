import type { UserRole } from '@futatlas/libs/contracts';
import type { Request } from 'express';

export interface AuthenticatedUser {
  readonly userId: string;
  readonly email: string;
  readonly role: UserRole;
}

export interface AuthenticatedHttpRequest extends Request {
  authenticatedUser?: AuthenticatedUser;
}
