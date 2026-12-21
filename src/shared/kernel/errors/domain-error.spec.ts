import { describe, expect, it } from 'vitest';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  UnprocessableEntityDomainError,
  ValidationError,
} from '@shared/kernel/errors/base-domain-errors.js';
import { DomainError } from '@shared/kernel/errors/domain-error.js';

describe('DomainError hierarchy', () => {
  it('stores code, message, kind, and i18n params on NotFoundError', () => {
    const error = new NotFoundError({
      code: 'UNIVERSE_NOT_FOUND',
      message: 'Universe not found',
      params: { slug: 'conamerica' },
    });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error.name).toBe('NotFoundError');
    expect(error.kind).toBe('NOT_FOUND');
    expect(error.code).toBe('UNIVERSE_NOT_FOUND');
    expect(error.message).toBe('Universe not found');
    expect(error.params).toEqual({ slug: 'conamerica' });
  });

  it('stores field details on ValidationError', () => {
    const error = new ValidationError({
      message: 'Invalid club payload',
      details: [{ field: 'code', message: 'Must have at most 6 characters' }],
    });

    expect(error.kind).toBe('VALIDATION');
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details).toEqual([{ field: 'code', message: 'Must have at most 6 characters' }]);
  });

  it('assigns expected default codes and kinds for each base domain error', () => {
    expect(new UnauthorizedError().kind).toBe('UNAUTHORIZED');
    expect(new ForbiddenError().kind).toBe('FORBIDDEN');
    expect(new ConflictError({ message: 'Slug already in use' }).kind).toBe('CONFLICT');
    expect(new UnprocessableEntityDomainError({ message: 'Rule violated' }).kind).toBe(
      'UNPROCESSABLE',
    );
  });

  it('uses default codes and messages when instantiated with no arguments', () => {
    expect(new NotFoundError().code).toBe('RESOURCE_NOT_FOUND');
    expect(new ConflictError().code).toBe('RESOURCE_CONFLICT');
    expect(new UnprocessableEntityDomainError().code).toBe('DOMAIN_RULE_VIOLATION');
  });
});
