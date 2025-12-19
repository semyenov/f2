# @cqrs/federation - Source Tree Analysis

**Date:** 2025-12-19T07:29:28Z

## Overview

This document provides a comprehensive analysis of the source code directory structure for the @cqrs/federation library. The project follows a modular, layered architecture organized by functional concerns, enabling clear separation of responsibilities and optimal tree-shaking for production builds.

## Complete Directory Structure

```
f2/
├── src/
│   ├── api/                          # User-facing API layer
│   │   ├── advanced/                 # Ultra-strict patterns with phantom types
│   │   │   ├── index.ts
│   │   │   └── strict.ts
│   │   ├── index.ts                  # API barrel exports
│   │   └── simple/                   # Simplified facade API
│   │       ├── facade.ts
│   │       └── index.ts
│   ├── federation/                   # Apollo Federation layer
│   │   ├── composition/              # Schema composition
│   │   │   ├── composer.ts
│   │   │   └── index.ts
│   │   ├── entities/                 # Entity management
│   │   │   ├── index.ts
│   │   │   └── mesh.ts
│   │   ├── index.ts                  # Federation barrel exports
│   │   └── subgraphs/                # Subgraph management
│   │       ├── index.ts
│   │       └── subgraph.ts
│   ├── index.ts                      # Main entry point
│   ├── infrastructure/               # Production infrastructure
│   │   ├── index.ts
│   │   ├── performance/              # Performance optimizations
│   │   │   ├── index.ts
│   │   │   ├── modules/              # Performance modules
│   │   │   │   ├── cache.ts
│   │   │   │   ├── dataloader.ts
│   │   │   │   ├── index.ts
│   │   │   │   └── metrics.ts
│   │   │   └── performance.ts
│   │   ├── resilience/               # Resilience patterns
│   │   │   ├── error-boundaries.ts
│   │   │   ├── index.ts
│   │   │   └── modules/              # Resilience modules
│   │   │       ├── circuit-breaker.ts
│   │   │       └── index.ts
│   │   └── subscriptions/            # Real-time subscriptions
│   │       ├── index.ts
│   │       └── subscriptions.ts
│   ├── runtime/                      # Core runtime layer
│   │   ├── core/                     # Core functionality
│   │   │   ├── builders/            # Entity builders
│   │   │   │   └── entity-builder.ts
│   │   │   ├── errors/              # Error system
│   │   │   │   └── errors.ts
│   │   │   ├── index.ts
│   │   │   ├── schema-first-patterns.ts
│   │   │   └── types/               # Type definitions
│   │   │       └── types.ts
│   │   ├── effect/                  # Effect-TS services
│   │   │   ├── index.ts
│   │   │   └── services/            # Effect services
│   │   │       ├── config.ts
│   │   │       ├── index.ts
│   │   │       ├── layers.ts
│   │   │       └── logger.ts
│   │   ├── index.ts                 # Runtime barrel exports
│   │   └── schema/                  # Schema processing
│   │       ├── ast/                 # AST conversion
│   │       │   └── ast.ts
│   │       └── index.ts
│   └── tooling/                     # Development tools
│       ├── cli/                     # CLI interface
│       │   └── index.ts
│       ├── cloud/                   # Cloud deployment
│       │   ├── edge.ts
│       │   ├── index.ts
│       │   ├── kubernetes/          # Kubernetes operator
│       │   │   ├── index.ts
│       │   │   ├── presets.ts
│       │   │   └── types.ts
│       │   ├── kubernetes.ts
│       │   └── multi-cloud.ts
│       ├── devtools/                # Development tools
│       │   ├── index.ts
│       │   ├── playground.ts
│       │   ├── profiler.ts
│       │   └── schema-tools.ts
│       ├── index.ts
│       └── testing/                 # Testing utilities
│           └── index.ts
├── tests/                           # Test suite
│   ├── integration/                # Integration tests
│   │   ├── federation/
│   │   │   └── composition.test.ts
│   │   ├── federation-composer.test.ts
│   │   └── federation-e2e.test.ts
│   ├── property-based/              # Property-based tests
│   │   └── entity-validation.test.ts
│   ├── setup.ts                    # Test setup
│   ├── tsconfig.json               # Test TypeScript config
│   ├── unit/                       # Unit tests
│   │   ├── core/
│   │   │   ├── entity-builder-coverage.test.ts
│   │   │   ├── entity-builder.test.ts
│   │   │   ├── errors-coverage.test.ts
│   │   │   ├── errors.test.ts
│   │   │   ├── schema-first-patterns.test.ts
│   │   │   └── ultra-strict-entity-builder.test.ts
│   │   ├── federation/
│   │   └── schema/
│   └── utils/                      # Test utilities
│       └── test-layers.ts
├── infrastructure/                  # Infrastructure as Code
│   └── pulumi/                     # Pulumi configuration
│       ├── index.ts
│       ├── package.json
│       ├── Pulumi.dev.yaml
│       ├── Pulumi.yaml
│       └── tsconfig.json
├── docs/                           # Generated TypeDoc documentation
├── dist/                           # Build output
├── coverage/                       # Test coverage reports
└── [config files]                  # Root configuration files
```

## Critical Directories

### `src/runtime/core/`

**Purpose:** Core runtime functionality that is always needed at runtime

**Contains:**
- Entity builders (`builders/entity-builder.ts`): Fluent builders for creating federated GraphQL entities
- Error system (`errors/errors.ts`): Comprehensive error hierarchy with discriminated unions
- Type definitions (`types/types.ts`): Core type definitions with branded types
- Schema-first patterns (`schema-first-patterns.ts`): Schema evolution and migration tools

**Entry Points:** `index.ts` - Barrel export for core functionality

**Integration:** Core layer is the foundation for all other layers. Federation, Infrastructure, and API layers depend on core types and builders.

### `src/federation/`

**Purpose:** Apollo Federation 2.x specific functionality

**Contains:**
- Schema composition (`composition/composer.ts`): Federated schema composition with hot reloading
- Subgraph management (`subgraphs/subgraph.ts`): Service discovery and health monitoring
- Entity management (`entities/mesh.ts`): Entity resolution and GraphQL Mesh integration

**Entry Points:** `index.ts` - Barrel export for federation components

**Integration:** Depends on runtime/core. Used by infrastructure layer for performance optimizations and resilience patterns.

### `src/infrastructure/`

**Purpose:** Production-ready features for resilience and performance

**Contains:**
- Performance optimizations (`performance/`): Query plan caching, DataLoader batching, metrics
- Resilience patterns (`resilience/`): Circuit breakers, error boundaries, fault tolerance
- Subscriptions (`subscriptions/`): Real-time GraphQL subscriptions

**Entry Points:** `index.ts` - Barrel export for infrastructure components

**Integration:** Depends on federation layer. Provides production features for federated services.

### `src/api/`

**Purpose:** User-facing APIs with different complexity levels

**Contains:**
- Simple facade (`simple/facade.ts`): Simplified API for quick setup without Effect-TS complexity
- Advanced patterns (`advanced/strict.ts`): Ultra-strict patterns with phantom types and compile-time validation

**Entry Points:** `index.ts` - Barrel export for API components

**Integration:** Provides simplified interfaces over federation and runtime layers.

### `src/tooling/`

**Purpose:** Development and deployment tools

**Contains:**
- CLI (`cli/index.ts`): Command-line interface for project scaffolding and validation
- Testing utilities (`testing/`): Test harness and mock generators
- DevTools (`devtools/`): GraphQL playground, profiler, schema visualization
- Cloud deployment (`cloud/`): Kubernetes operator, multi-cloud deployment strategies

**Entry Points:** `index.ts` - Barrel export for tooling components

**Integration:** Development tools that assist in building and deploying federation services.

## Entry Points

- **Main Entry:** `src/index.ts` - Primary library entry point, re-exports commonly used items
- **Runtime Entry:** `src/runtime/index.ts` - Core runtime functionality
- **Federation Entry:** `src/federation/index.ts` - Federation-specific features
- **Infrastructure Entry:** `src/infrastructure/index.ts` - Production features
- **API Entry:** `src/api/index.ts` - User-facing APIs
- **Tooling Entry:** `src/tooling/index.ts` - Development tools

## File Organization Patterns

### Barrel Exports

All major directories use `index.ts` files as barrel exports:
- Re-exports all public APIs from the directory
- Enables clean import paths (e.g., `@cqrs/federation/runtime`)
- Supports tree-shaking for optimal bundle sizes

### Module Separation

Modules are organized by functional concern:
- **Runtime**: Core functionality always needed
- **Federation**: Apollo Federation specific features
- **Infrastructure**: Production features (optional)
- **API**: User-facing interfaces (optional)
- **Tooling**: Development tools (dev dependencies)

### Type Definitions

Type definitions follow a consistent pattern:
- Core types in `runtime/core/types/types.ts`
- Federation-specific types in respective federation modules
- Public API types exported through barrel exports

## Key File Types

### TypeScript Source Files (`*.ts`)

- **Pattern:** `**/*.ts`
- **Purpose:** All source code written in TypeScript with strict mode
- **Examples:** `src/runtime/core/builders/entity-builder.ts`, `src/federation/composition/composer.ts`

### Test Files (`*.test.ts`)

- **Pattern:** `tests/**/*.test.ts`
- **Purpose:** Unit, integration, and property-based tests
- **Examples:** `tests/unit/core/entity-builder.test.ts`, `tests/integration/federation-composer.test.ts`

### Configuration Files

- **TypeScript Config:** `tsconfig.json`, `tsconfig.build.json` - TypeScript compiler configuration
- **Build Config:** `tsdown.config.ts` - Build tool configuration
- **Test Config:** `vitest.config.ts` - Test runner configuration
- **Lint Config:** `eslint.config.js` - ESLint configuration
- **Package Config:** `package.json` - Package metadata and dependencies

## Configuration Files

- **`package.json`**: Package metadata, dependencies, scripts, exports configuration
- **`tsconfig.json`**: Main TypeScript configuration with strict mode and path mappings
- **`tsconfig.build.json`**: Production build configuration
- **`tsdown.config.ts`**: Build tool configuration for ESM/CJS dual builds
- **`vitest.config.ts`**: Test runner configuration with Effect-TS compatibility
- **`eslint.config.js`**: ESLint configuration with functional programming rules
- **`typedoc.json`**: TypeDoc configuration for API documentation generation
- **`knip.config.ts`**: Dead code detection configuration

## Notes for Development

### Import Paths

The project uses TypeScript path mappings for clean imports:
- `@/*` → `./src/*`
- `@runtime/*` → `./src/runtime/*`
- `@federation/*` → `./src/federation/*`
- `@infrastructure/*` → `./src/infrastructure/*`
- `@api/*` → `./src/api/*`
- `@tooling/*` → `./src/tooling/*`

### Build Output

- **ESM:** `dist/*.js` - ES Module format
- **CJS:** `dist/*.cjs` - CommonJS format
- **Types:** `dist/*.d.ts` - TypeScript declaration files

### Test Organization

Tests mirror the source structure:
- Unit tests in `tests/unit/` matching `src/` structure
- Integration tests in `tests/integration/`
- Property-based tests in `tests/property-based/`
- Test utilities in `tests/utils/`

---

_Generated using BMAD Method `document-project` workflow_

