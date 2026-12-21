import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorResponse } from '@futatlas/libs/contracts';
import type { Request, Response } from 'express';
import { DomainError } from '@shared/kernel/index.js';
import { buildApiErrorPayload, mapDomainErrorToHttpStatus } from './either-http.mapper.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function defaultCodeForStatus(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return 'BAD_REQUEST';
    case HttpStatus.UNAUTHORIZED:
      return 'UNAUTHORIZED';
    case HttpStatus.FORBIDDEN:
      return 'FORBIDDEN';
    case HttpStatus.NOT_FOUND:
      return 'NOT_FOUND';
    case HttpStatus.CONFLICT:
      return 'CONFLICT';
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return 'UNPROCESSABLE_ENTITY';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'TOO_MANY_REQUESTS';
    case HttpStatus.SERVICE_UNAVAILABLE:
      return 'SERVICE_UNAVAILABLE';
    default:
      return 'INTERNAL_SERVER_ERROR';
  }
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();

    if (exception instanceof DomainError) {
      response
        .status(mapDomainErrorToHttpStatus(exception.kind))
        .json(buildApiErrorPayload(exception));
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const rawResponse = exception.getResponse();

      if (
        isRecord(rawResponse) &&
        typeof rawResponse['code'] === 'string' &&
        typeof rawResponse['message'] === 'string'
      ) {
        response.status(status).json(rawResponse);
        return;
      }

      const message =
        typeof rawResponse === 'string'
          ? rawResponse
          : isRecord(rawResponse) && typeof rawResponse['message'] === 'string'
            ? rawResponse['message']
            : exception.message;

      const normalized = {
        code: defaultCodeForStatus(status),
        message,
      } as ApiErrorResponse;

      response.status(status).json(normalized);
      return;
    }

    this.logger.error(
      `Unhandled exception on ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    const internalPayload = {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    } as ApiErrorResponse;

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(internalPayload);
  }
}
