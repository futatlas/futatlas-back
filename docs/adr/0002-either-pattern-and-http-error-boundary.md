# ADR-0002: Explicit Error Handling via Either and HTTP Boundary Translation

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

Using `throw new NotFoundException(...)` inside domain entities or use cases couples core business rules to NestJS HTTP semantics and hides failure modes from TypeScript function signatures. Furthermore, FutAtlas supports multiple UI locales (`en`, `pt-BR`, `es`), meaning the backend must return structured, stable error identifiers and interpolation parameters rather than hardcoded localized text.

## Decision

1. **Functional Result Type (`Either<L, R>`):** Expected business failures are returned explicitly as `Left<DomainError>` and successful outcomes as `Right<T>` across domain and application layers. Exceptions are reserved strictly for unexpected infrastructure or runtime failures.
2. **Framework-Agnostic `DomainError` Hierarchy:** All domain errors extend `DomainError` in `src/shared/kernel/errors/` and carry:
   - `kind`: Semantic category (`VALIDATION`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `UNPROCESSABLE`, `INTERNAL`).
   - `code`: Stable machine-readable code (e.g., `UNIVERSE_NOT_FOUND`).
   - `message`: Technical English fallback message.
   - `params` / `details`: Optional structured metadata for frontend i18n interpolation and field-level validation feedback.
3. **Single HTTP Translation Boundary (`src/shared/http/`):**
   - `either-http.mapper.ts` maps `DomainErrorKind` to HTTP status codes and converts `Either<DomainError, R>` via `unwrapEither()`.
   - `GlobalExceptionFilter` intercepts `DomainError`, `HttpException`, and unhandled errors, normalizing every failure response into the shared `ApiErrorResponse` contract from `@futatlas/libs/contracts` and masking unexpected 500 stack traces from clients.

## Alternatives Considered

- **Throwing NestJS `HttpException` inside use cases:** Rejected because it leaks HTTP transport concerns into the domain/application layers and breaks framework independence.
- **Returning nullable values or custom `{ ok, error }` objects per use case:** Rejected in favor of a single, type-narrowing `Either` primitive shared across the entire backend.

## Consequences

- **Positive:** Compiler-enforced handling of business failure paths, consistent API error payloads across all endpoints, and full readiness for multi-language frontend error rendering.
- **Negative:** Controllers must unwrap `Either` results explicitly via `unwrapEither()`.
