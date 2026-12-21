import { HttpException, HttpStatus } from '@nestjs/common';
import type { ApiErrorResponse } from '@futatlas/libs/contracts';
import type { DomainError, DomainErrorKind, Either } from '@shared/kernel/index.js';

const DOMAIN_ERROR_STATUS_MAP: Record<DomainErrorKind, HttpStatus> = {
  VALIDATION: HttpStatus.BAD_REQUEST,
  UNAUTHORIZED: HttpStatus.UNAUTHORIZED,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CONFLICT: HttpStatus.CONFLICT,
  UNPROCESSABLE: HttpStatus.UNPROCESSABLE_ENTITY,
  INTERNAL: HttpStatus.INTERNAL_SERVER_ERROR,
};

export function mapDomainErrorToHttpStatus(kind: DomainErrorKind): HttpStatus {
  return DOMAIN_ERROR_STATUS_MAP[kind];
}

export function buildApiErrorPayload(error: DomainError): ApiErrorResponse {
  return {
    code: error.code,
    message: error.message,
    ...(error.params !== undefined ? { params: error.params } : {}),
    ...(error.details !== undefined ? { details: [...error.details] } : {}),
  } as ApiErrorResponse;
}

export function toHttpException(error: DomainError): HttpException {
  return new HttpException(buildApiErrorPayload(error), mapDomainErrorToHttpStatus(error.kind));
}

export function unwrapEither<R>(result: Either<DomainError, R>): R {
  if (result.isLeft()) {
    throw toHttpException(result.value);
  }

  return result.value;
}
