# ADR-0004: Shared Zod Contracts via `@futatlas/libs` and HTTP Validation Boundary

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

FutAtlas is developed across separate repositories (`futatlas-libs`, `futatlas-back`, `futatlas-front`). Duplicating DTO definitions and validation logic with `class-validator` in NestJS and separate TypeScript interfaces in React creates schema drift and runtime mismatches.

## Decision

1. **Single Source of Truth in `@futatlas/libs`:** Define API request/response schemas, enums, error payloads (`ApiErrorResponse`), and Data Pack DSL schemas using Zod in `@futatlas/libs/contracts`, published to GitHub Packages.
2. **HTTP Boundary Validation with `ZodValidationPipe`:** Validate incoming HTTP payloads at the controller boundary using `ZodValidationPipe` (`src/shared/http/zod-validation.pipe.ts`), mapping Zod issues into `ValidationError` (`VALIDATION_ERROR` with per-field `details`).
3. **OpenAPI Documentation:** Expose Swagger UI at `/docs` and the OpenAPI JSON spec at `/docs-json` in non-production environments, configured with JWT Bearer authentication.

## Alternatives Considered

- **`class-validator` + `class-transformer` DTO classes:** Rejected because it duplicates validation schemas already defined in `@futatlas/libs` and relies on runtime reflection decorators that add friction under native ESM.

## Consequences

- **Positive:** Compile-time and runtime contract parity between backend and frontend, zero DTO duplication, and consistent validation error formatting.
- **Negative:** Requires explicit Swagger metadata/DTO annotations where OpenAPI schema generation cannot infer directly from Zod pipes.
