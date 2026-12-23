import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  UnprocessableEntityDomainError,
  ValidationError,
} from '@shared/kernel/index.js';

export class InvalidEmailError extends ValidationError {
  constructor(email: string) {
    super({
      code: 'IAM_INVALID_EMAIL',
      message: 'Email format is invalid',
      params: { email },
    });
  }
}

export class InvalidDisplayNameError extends ValidationError {
  constructor() {
    super({
      code: 'IAM_INVALID_DISPLAY_NAME',
      message: 'Display name must be between 2 and 120 characters',
    });
  }
}

export class WeakPasswordError extends ValidationError {
  constructor() {
    super({
      code: 'IAM_WEAK_PASSWORD',
      message: 'Password does not meet minimum security requirements',
    });
  }
}

export class EmailAlreadyInUseError extends ConflictError {
  constructor(email: string) {
    super({
      code: 'IAM_EMAIL_ALREADY_IN_USE',
      message: 'Email address is already registered',
      params: { email },
    });
  }
}

export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super({
      code: 'IAM_INVALID_CREDENTIALS',
      message: 'Invalid email or password',
    });
  }
}

export class AccountInactiveError extends ForbiddenError {
  constructor() {
    super({
      code: 'IAM_ACCOUNT_INACTIVE',
      message: 'User account is inactive',
    });
  }
}

export class InvalidRefreshTokenError extends UnauthorizedError {
  constructor() {
    super({
      code: 'IAM_INVALID_REFRESH_TOKEN',
      message: 'Refresh token is invalid, expired, or revoked',
    });
  }
}

export class RefreshTokenReuseDetectedError extends UnauthorizedError {
  constructor() {
    super({
      code: 'IAM_REFRESH_TOKEN_REUSE_DETECTED',
      message: 'Refresh token reuse detected; session family has been revoked',
    });
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor() {
    super({
      code: 'IAM_USER_NOT_FOUND',
      message: 'User not found',
    });
  }
}

export class CannotDemoteLastAdminError extends UnprocessableEntityDomainError {
  constructor() {
    super({
      code: 'CANNOT_DEMOTE_LAST_ADMIN',
      message: 'Cannot demote or deactivate the last active administrator',
    });
  }
}
