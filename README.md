# FutAtlas Backend (`futatlas-back`)

Backend API for **FutAtlas**, a football universe worldbuilding, governance, and competition simulation platform. Built with **NestJS 12 (native ESM)**, **TypeScript 6**, **PostgreSQL 16**, **Prisma 7**, and **Vitest**, following **Domain-Driven Design (DDD)**, **Hexagonal Architecture**, and **Inside-Out TDD**.

## Tech Stack

| Layer                  | Technology                                                                      |
| :--------------------- | :------------------------------------------------------------------------------ |
| **Runtime & Language** | Node.js 24 (`>=20.0.0`), TypeScript `^6` (`NodeNext`, ESM)                      |
| **Framework & API**    | NestJS 12, Express, OpenAPI/Swagger (`/docs`)                                   |
| **Shared Contracts**   | `@futatlas/libs` (Zod schemas & typed client via GitHub Packages)               |
| **Database & ORM**     | PostgreSQL 16, Prisma 7 (multi-file schema, `@prisma/adapter-pg`)               |
| **Testing**            | Vitest (unit + V8 coverage thresholds), Supertest, ephemeral PostgreSQL schemas |
| **Quality Gates**      | ESLint (`eslint-plugin-boundaries`), Prettier, Husky, GitHub Actions CI         |

## Architecture Overview

`futatlas-back` is structured as a **Modular Monolith** with strict Hexagonal boundaries enforced automatically at lint time by `eslint-plugin-boundaries`:

| Path                     | Responsibility                                                                                                                                       |
| :----------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/kernel/`     | Pure TypeScript DDD primitives (`Either`, `Entity`, `AggregateRoot`, `ValueObject`, `UniqueEntityID`, `DomainError`). Zero framework or ORM imports. |
| `src/shared/http/`       | NestJS HTTP boundary adapters (`ZodValidationPipe`, `EitherHttpMapper`, `GlobalExceptionFilter` returning `ApiErrorResponse`).                       |
| `src/shared/database/`   | `PrismaService` (configured with `@prisma/adapter-pg` and explicit `?schema=` routing) and `DatabaseModule`.                                         |
| `src/shared/config/`     | Environment schema validation (`env.schema.ts`).                                                                                                     |
| `src/modules/<context>/` | Bounded contexts split into `domain/`, `application/`, `infra/`, and `presentation/`.                                                                |
| `prisma/schema/`         | Multi-file Prisma 7 schema split by context (`base`, `iam`, `universe`, `geo`, `governance`, `clubs`).                                               |
| `test/`                  | Ephemeral PostgreSQL schema harness and integration test suites (`*.int-spec.ts`).                                                                   |

For detailed architectural rationale, see the [Architectural Decision Records](./docs/adr/README.md).

## Prerequisites

- **Node.js** `>=20.0.0` (recommended: Node 24)
- **pnpm** (via Corepack or standalone)
- **Docker** & **Docker Compose** (for local PostgreSQL 16)
- **GitHub Packages token** with `read:packages` scope to install `@futatlas/libs`

### GitHub Packages Authentication

The repository `.npmrc` points the `@futatlas` scope to `https://npm.pkg.github.com`. Add your personal access token to your global user `~/.npmrc` (never commit tokens to the repository):

```ini
//[npm.pkg.github.com/:_authToken=YOUR_GITHUB_PAT_WITH_READ_PACKAGES](https://npm.pkg.github.com/:_authToken=YOUR_GITHUB_PAT_WITH_READ_PACKAGES)
```

## Getting Started

1. **Install dependencies:**

   ```bash
   pnpm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` and adjust values if needed (for example, changing the port if `5432` is already in use locally):

   ```bash
   cp .env.example .env
   ```

   Required variables:

   | Variable       | Description                                               | Example                                                                    |
   | :------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------- |
   | `NODE_ENV`     | Runtime environment (`development`, `test`, `production`) | `development`                                                              |
   | `PORT`         | HTTP server port                                          | `3000`                                                                     |
   | `LOG_LEVEL`    | Application log level                                     | `debug`                                                                    |
   | `CORS_ORIGIN`  | Allowed frontend origin                                   | `http://localhost:5173`                                                    |
   | `DATABASE_URL` | PostgreSQL connection string                              | `postgresql://futatlas:futatlas@127.0.0.1:5432/futatlas_dev?schema=public` |

3. **Start PostgreSQL 16, generate Prisma Client, and apply migrations:**

   ```bash
   pnpm db:up
   pnpm db:generate
   pnpm db:migrate
   ```

4. **Start the development server:**

   ```bash
   pnpm start:dev
   ```

   - **API Base URL:** `http://localhost:3000/api/v1`
   - **Health Check:** `http://localhost:3000/api/v1/health`
   - **Swagger UI:** `http://localhost:3000/docs` (non-production only)
   - **OpenAPI JSON:** `http://localhost:3000/docs-json` (non-production only)

## Scripts & Quality Gates

| Command                       | Description                                                                         |
| :---------------------------- | :---------------------------------------------------------------------------------- |
| `pnpm start:dev`              | Run NestJS in watch mode                                                            |
| `pnpm build`                  | Compile TypeScript to `dist/` and resolve path aliases                              |
| `pnpm typecheck`              | Run `tsc --noEmit`                                                                  |
| `pnpm lint`                   | Run ESLint including `eslint-plugin-boundaries` architectural checks                |
| `pnpm format`                 | Format code with Prettier and Prisma schemas with `prisma format`                   |
| `pnpm format:check`           | Verify formatting without modifying files                                           |
| `pnpm test:unit`              | Run fast unit tests (`*.spec.ts`)                                                   |
| `pnpm test:cov`               | Run unit tests and enforce V8 coverage thresholds                                   |
| `pnpm test:int`               | Run integration tests (`*.int-spec.ts`) using isolated ephemeral PostgreSQL schemas |
| `pnpm test:int:watch`         | Run integration tests in watch mode                                                 |
| `pnpm verify`                 | Pre-push quality gate (`db:generate`, `typecheck`, `lint`, `test:cov`, `build`)     |
| `pnpm verify:full`            | Full verification including PostgreSQL integration suites                           |
| `pnpm db:up` / `pnpm db:down` | Start or stop the local PostgreSQL 16 Docker container                              |
| `pnpm db:generate`            | Generate the Prisma 7 client into `src/generated/prisma`                            |
| `pnpm db:migrate`             | Create and apply migrations in development                                          |
| `pnpm db:deploy`              | Apply pending migrations in CI/production                                           |
| `pnpm db:studio`              | Open Prisma Studio                                                                  |

### Coverage Policy

- **Unit suite global threshold:** `85%` lines/statements/functions, `80%` branches.
- **Shared Kernel (`src/shared/kernel/**`) & Module Domains (`src/modules/*/domain/**`):** `95%` lines/statements/functions, `90%` branches.
- **Framework bootstrap, Swagger wiring, and Prisma adapters:** Validated through real PostgreSQL integration suites (`pnpm test:int`) rather than mocked unit tests.

## Contributing Conventions

- **English-only internals:** All source code, identifiers, comments, error messages, migrations, ADRs, and commit messages are written strictly in English.
- **Conventional Commits:** Use `feat(...)`, `fix(...)`, `chore(...)`, `docs(...)`, `refactor(...)`, `test(...)`.
- **Inside-Out TDD:** Write failing unit tests for pure domain and application logic first, then implement and verify infrastructure adapters against ephemeral PostgreSQL schemas.
