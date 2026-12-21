import { type ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toHttpException } from '@shared/http/either-http.mapper.js';
import { GlobalExceptionFilter } from '@shared/http/global-exception.filter.js';
import { NotFoundError } from '@shared/kernel/index.js';

function createMockHost(url = '/api/v1/universes') {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });

  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url, method: 'GET' }),
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('GlobalExceptionFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('forwards DomainError exceptions directly in ApiError shape', () => {
    const filter = new GlobalExceptionFilter();
    const { host, status, json } = createMockHost();

    filter.catch(
      new NotFoundError({
        code: 'UNIVERSE_NOT_FOUND',
        message: 'Universe not found',
        params: { slug: 'conamerica' },
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'UNIVERSE_NOT_FOUND',
        message: 'Universe not found',
        params: { slug: 'conamerica' },
      }),
    );
  });

  it('preserves structured ApiError payloads from HttpException', () => {
    const filter = new GlobalExceptionFilter();
    const { host, status, json } = createMockHost();
    const exception = toHttpException(
      new NotFoundError({ code: 'CLUB_NOT_FOUND', message: 'Club not found' }),
    );

    filter.catch(exception, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'CLUB_NOT_FOUND',
        message: 'Club not found',
      }),
    );
  });

  it('normalizes default NestJS HttpException responses into ApiError shape', () => {
    const filter = new GlobalExceptionFilter();
    const { host, status, json } = createMockHost();

    filter.catch(new HttpException('Cannot GET /unknown', HttpStatus.NOT_FOUND), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'NOT_FOUND',
        message: 'Cannot GET /unknown',
      }),
    );
  });

  it('masks unexpected errors as 500 INTERNAL_SERVER_ERROR and logs them', () => {
    const loggerSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const filter = new GlobalExceptionFilter();
    const { host, status, json } = createMockHost();

    filter.catch(new Error('Sensitive SQL connection string leaked'), host);

    expect(loggerSpy).toHaveBeenCalledTimes(1);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      }),
    );
  });

  it.each([
    [HttpStatus.BAD_REQUEST, 'BAD_REQUEST'],
    [HttpStatus.UNAUTHORIZED, 'UNAUTHORIZED'],
    [HttpStatus.FORBIDDEN, 'FORBIDDEN'],
    [HttpStatus.CONFLICT, 'CONFLICT'],
    [HttpStatus.UNPROCESSABLE_ENTITY, 'UNPROCESSABLE_ENTITY'],
    [HttpStatus.TOO_MANY_REQUESTS, 'TOO_MANY_REQUESTS'],
    [HttpStatus.SERVICE_UNAVAILABLE, 'SERVICE_UNAVAILABLE'],
    [HttpStatus.BAD_GATEWAY, 'INTERNAL_SERVER_ERROR'],
  ])('maps default NestJS HttpException status %s to code %s', (httpStatus, expectedCode) => {
    const filter = new GlobalExceptionFilter();
    const { host, status, json } = createMockHost();

    filter.catch(new HttpException({ message: 'Failure' }, httpStatus), host);

    expect(status).toHaveBeenCalledWith(httpStatus);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ code: expectedCode, message: 'Failure' }),
    );
  });

  it('handles non-Error thrown values safely', () => {
    const loggerSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const filter = new GlobalExceptionFilter();
    const { host, status, json } = createMockHost();

    filter.catch('unexpected-string-throw', host);

    expect(loggerSpy).toHaveBeenCalledTimes(1);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ code: 'INTERNAL_SERVER_ERROR' }));
  });
});
