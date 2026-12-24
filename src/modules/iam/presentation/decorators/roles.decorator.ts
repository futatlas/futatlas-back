import type { UserRole } from '@futatlas/libs/contracts';
import { SetMetadata } from '@nestjs/common';

export const REQUIRED_ROLES_METADATA_KEY = 'iam:required_roles';

export const Roles = (...allowedRoles: UserRole[]) =>
  SetMetadata(REQUIRED_ROLES_METADATA_KEY, allowedRoles);
