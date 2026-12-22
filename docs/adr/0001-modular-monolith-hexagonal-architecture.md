# ADR-0001: Modular Monolith with Hexagonal Architecture and ESLint Boundaries

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

FutAtlas spans multiple interrelated domains — Identity & Access Management (`iam`), Universes, Geography (`geo`), Governance/Organizations, Clubs/Teams/Stadiums, and the Competition & Simulation Engine. Splitting these into distributed microservices early would introduce network latency, distributed transaction complexity, and operational overhead without immediate scaling justification.

At the same time, an unconstrained NestJS monolith easily degrades into a tightly coupled codebase where domain entities depend on Prisma models, HTTP decorators, or other modules' internals.

## Decision

1. **Modular Monolith:** Structure `futatlas-back` as a single deployable NestJS 12 application (native ESM, TypeScript `NodeNext`) organized into explicit bounded-context modules under `src/modules/<context>/`.
2. **Hexagonal Architecture (Ports & Adapters) per module:**
   - `domain/`: Pure TypeScript entities, aggregates, value objects, domain errors, and repository/service ports. Zero imports from NestJS, Prisma, Express, or other frameworks.
   - `application/`: Use cases orchestrating domain logic exclusively through domain ports.
   - `infra/`: Concrete adapters (Prisma repositories, external gateways) implementing domain ports.
   - `presentation/`: HTTP controllers, route wiring, and request/response mapping.
3. **Automated Architectural Enforcement:** Enforce layer and cross-module dependency rules at lint time using `eslint-plugin-boundaries`. Violations fail both local `pnpm verify` (pre-push Husky hook) and CI builds.
4. **Explicit DI Tokens in ESM:** Use `@Inject(...)` on NestJS constructors where TypeScript `NodeNext` + `isolatedModules` metadata emission can degrade parameter types.

## Alternatives Considered

- **Microservices from day one:** Rejected due to premature operational complexity and tight transactional consistency needs across universe entities.
- **Standard NestJS layered architecture (`controllers/services/prisma`):** Rejected because business rules become coupled to ORM models and HTTP exceptions, making inside-out TDD slower and harder to isolate.

## Consequences

- **Positive:** Fast local iteration, single transactional PostgreSQL database, clear module boundaries that can be extracted into separate services later if needed, and pure unit tests for domain/application logic.
- **Negative:** Requires extra boilerplate (domain mappers, explicit ports, and `.js` import extensions under `NodeNext`).
