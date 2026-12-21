import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  mapDomainErrorToHttpStatus,
  toHttpException,
  unwrapEither,
} from '@shared/http/either-http.mapper.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  UnprocessableEntityDomainError,
  ValidationError,
  left,
  right,
} from '@shared/kernel/index.js';

describe('Either HTTP mapper', () => {
  it('maps each DomainErrorKind to the expected HTTP status code', () => {
    expect(mapDomainErrorToHttpStatus('VALIDATION')).toBe(HttpStatus.BAD_REQUEST);
    expect(mapDomainErrorToHttpStatus('UNAUTHORIZED')).toBe(HttpStatus.UNAUTHORIZED);
    expect(mapDomainErrorToHttpStatus('FORBIDDEN')).toBe(HttpStatus.FORBIDDEN);
    expect(mapDomainErrorToHttpStatus('NOT_FOUND')).toBe(HttpStatus.NOT_FOUND);
    expect(mapDomainErrorToHttpStatus('CONFLICT')).toBe(HttpStatus.CONFLICT);
    expect(mapDomainErrorToHttpStatus('UNPROCESSABLE')).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(mapDomainErrorToHttpStatus('INTERNAL')).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('converts a DomainError into an HttpException carrying code, message, params, and details', () => {
    const error = new ConflictError({
      code: 'CLUB_SLUG_TAKEN',
      message: 'Club slug is already in use',
      params: { slug: 'penarol' },
    });

    const exception = toHttpException(error);

    expect(exception).toBeInstanceOf(HttpException);
    expect(exception.getStatus()).toBe(HttpStatus.CONFLICT);
    expect(exception.getResponse()).toMatchObject({
      code: 'CLUB_SLUG_TAKEN',
      message: 'Club slug is already in use',
      params: { slug: 'penarol' },
    });
  });

  it('returns the Right value when unwrapping a successful Either', () => {
    const value = unwrapEither(right({ id: 'abc' }));
    expect(value).toEqual({ id: 'abc' });
  });

  it('throws the mapped HttpException when unwrapping a Left Either', () => {
    const failure = left(
      new NotFoundError({
        code: 'TEAM_NOT_FOUND',
        message: 'Team not found',
      }),
    );

    expect(() => unwrapEither(failure)).toThrow(HttpException);

    try {
      unwrapEither(failure);
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });

  it('handles every concrete base error without throwing unexpected statuses', () => {
    expect(toHttpException(new ValidationError()).getStatus()).toBe(HttpStatus.BAD_REQUEST);
    expect(toHttpException(new UnauthorizedError()).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    expect(toHttpException(new ForbiddenError()).getStatus()).toBe(HttpStatus.FORBIDDEN);
    expect(toHttpException(new UnprocessableEntityDomainError()).getStatus()).toBe(
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  });
});
