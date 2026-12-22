# ADR-0003: Prisma 7 Multi-File Schema and Ephemeral PostgreSQL Test Schemas

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

FutAtlas models multiple bounded contexts (`iam`, `universe`, `geo`, `governance`, `clubs`) with PostgreSQL-specific constraints — such as enforcing unique materialized paths for global geographic locations where `universe_id IS NULL`. A single monolithic `schema.prisma` grows hard to maintain, and integration tests sharing a single `public` schema become flaky or require slow sequential truncation.

## Decision

1. **Prisma 7 Multi-File Schema:** Configure `prisma.config.ts` to load `prisma/schema/`, splitting models by bounded context (`base.prisma`, `iam.prisma`, `universe.prisma`, `geo.prisma`, `governance.prisma`, `clubs.prisma`).
2. **Generated Client Inside `src/generated/prisma`:** Emit the ESM Prisma Client inside `src/generated/prisma` (gitignored and excluded from ESLint/coverage) so `tsconfig.build.json` (`rootDir: "./src"`) compiles cleanly to `dist/`. Restrict imports of `prisma-generated` via ESLint boundaries to `shared-database`, `module-infra`, and `test`.
3. **PostgreSQL Driver Adapter (`@prisma/adapter-pg`):** Instantiate `PrismaService` using `PrismaPg` and explicitly extract the `?schema=` query parameter from `DATABASE_URL` (since `node-postgres` ignores `?schema=` by default).
4. **Database-Level Partial Unique Indexes:** Complement Prisma migrations with raw SQL when PostgreSQL semantics require it, such as `geo_locations_global_path_key` (`WHERE "universe_id" IS NULL`).
5. **Ephemeral Schemas for Integration Tests:** Each Vitest integration suite (`*.int-spec.ts`) provisions an isolated PostgreSQL schema (`test_<uuid>`), runs real migrations via `prisma migrate deploy`, executes tests against PostgreSQL 16, and tears down with `DROP SCHEMA ... CASCADE`.

## Alternatives Considered

- **Mocking Prisma in unit tests for repositories:** Rejected because mocks do not validate SQL constraints, migrations, partial indexes, or transaction behavior.
- **SQLite or in-memory databases for integration tests:** Rejected due to divergence from PostgreSQL 16 features (`UUID`, `JSONB`, `TIMESTAMPTZ`, partial unique indexes).
- **Truncating tables in `public` between tests:** Rejected because it prevents safe parallel test suite execution and risks cross-test contamination.

## Consequences

- **Positive:** High-confidence integration tests running against real PostgreSQL migrations in full isolation, clean schema ownership per context, and fast CI feedback via GitHub Actions PostgreSQL 16 service container.
- **Negative:** Integration suites require a running PostgreSQL instance and pay a small one-time `prisma migrate deploy` setup cost per suite.
