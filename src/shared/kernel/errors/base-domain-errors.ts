import { DomainError, type DomainErrorDetail, type DomainErrorParams } from './domain-error.js';

export interface BaseDomainErrorInput {
  readonly code?: string;
  readonly message?: string;
  readonly params?: DomainErrorParams;
  readonly details?: readonly DomainErrorDetail[];
}

export class ValidationError extends DomainError {
  constructor(input: BaseDomainErrorInput = {}) {
    super({
      kind: 'VALIDATION',
      code: input.code ?? 'VALIDATION_ERROR',
      message: input.message ?? 'Validation failed',
      params: input.params,
      details: input.details,
    });
  }
}

export class UnauthorizedError extends DomainError {
  constructor(input: BaseDomainErrorInput = {}) {
    super({
      kind: 'UNAUTHORIZED',
      code: input.code ?? 'UNAUTHORIZED',
      message: input.message ?? 'Authentication required',
      params: input.params,
      details: input.details,
    });
  }
}

export class ForbiddenError extends DomainError {
  constructor(input: BaseDomainErrorInput = {}) {
    super({
      kind: 'FORBIDDEN',
      code: input.code ?? 'FORBIDDEN',
      message: input.message ?? 'You do not have permission to perform this action',
      params: input.params,
      details: input.details,
    });
  }
}

export class NotFoundError extends DomainError {
  constructor(input: BaseDomainErrorInput = {}) {
    super({
      kind: 'NOT_FOUND',
      code: input.code ?? 'RESOURCE_NOT_FOUND',
      message: input.message ?? 'Requested resource was not found',
      params: input.params,
      details: input.details,
    });
  }
}

export class ConflictError extends DomainError {
  constructor(input: BaseDomainErrorInput = {}) {
    super({
      kind: 'CONFLICT',
      code: input.code ?? 'RESOURCE_CONFLICT',
      message: input.message ?? 'Resource conflict detected',
      params: input.params,
      details: input.details,
    });
  }
}

export class UnprocessableEntityDomainError extends DomainError {
  constructor(input: BaseDomainErrorInput = {}) {
    super({
      kind: 'UNPROCESSABLE',
      code: input.code ?? 'DOMAIN_RULE_VIOLATION',
      message: input.message ?? 'Business rule violation',
      params: input.params,
      details: input.details,
    });
  }
}
