---
project_name: 'f2'
user_name: 'Alexander'
date: '2025-12-19T07:31:50Z'
sections_completed: ['technology_stack', 'language_rules', 'framework_rules', 'testing_rules', 'code_quality', 'workflow_rules', 'critical_rules']
status: 'complete'
rule_count: 50+
optimized_for_llm: true
existing_patterns_found: 15
---

# Project Context for AI Agents

_This file contains critical rules and patterns that AI agents must follow when implementing code in this project. Focus on unobvious details that agents might otherwise miss._

---

## Technology Stack & Versions

**Core Technologies:**
- TypeScript 5.9.2+ (strict mode with all strict flags enabled)
- Effect-TS 3.17.9+ (functional programming patterns)
- GraphQL 16.11.0+ (Apollo Federation 2.x)
- Node.js >=20.0.0 or Bun >=1.0.0

**Build & Development:**
- tsdown 0.14.2+ (ESM/CJS dual format builds)
- Vitest 3.2.4+ (test runner with Effect-TS compatibility)
- fast-check 4.2.0+ (property-based testing)
- ESLint 9.34.0+ with functional programming plugin
- Prettier 3.6.2+ (code formatting)

**Critical Version Constraints:**
- TypeScript 5.9+ required for advanced type system features (conditional types, mapped types)
- Effect-TS 3.17+ required for Schema AST patterns
- GraphQL 16.11+ required for Apollo Federation 2.x support

## Critical Implementation Rules

### Language-Specific Rules (TypeScript)

**TypeScript Configuration:**
- **Ultra-strict mode**: All strict flags enabled (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`, etc.)
- **Zero `any` types**: Public API must have zero `any` types - use `unknown` with proper type guards at boundaries
- **Type-level utilities**: Type inference utilities are type-level (compile-time only), not runtime functions
- **Advanced types**: Leverage conditional types, mapped types, and template literal types for type inference

**Import/Export Patterns:**
- **Path aliases**: Use `@runtime/*`, `@federation/*`, `@api/*` aliases instead of relative paths when possible
- **Import order**: External dependencies → Internal barrel exports → Relative imports
- **Barrel exports**: All modules use `index.ts` barrel exports for clean import paths
- **Namespace exports**: Use namespace pattern for related functionality (`ASTConversion`, `TypeInference`, `ErrorFactory`)

**Effect-TS Patterns:**
- **All async operations**: Must use `Effect.Effect<A, E, R>` - never raw Promises or async/await
- **Error handling**: Use `Effect.match()` with exhaustive pattern matching (`Match.exhaustive`)
- **Error factory**: Use `ErrorFactory` namespace for creating errors (`ErrorFactory.typeConversion()`, etc.)
- **Pipe pattern**: Use `pipe()` for function composition, not nested calls
- **Layer composition**: Use Effect Layers for dependency injection (`Layer.mergeAll()`, `Layer.provide()`)

**Type Inference Enhancement (NEW):**
- **Namespace pattern**: Use `TypeInference` namespace (matching `ASTConversion` pattern)
- **Type utilities**: Export as type aliases (`type InferType<TSchema>`), not runtime functions
- **Module location**: Type inference code goes in `src/runtime/schema/types/`
- **Separation**: Type inference (`types/`) separate from AST conversion (`ast/`)

### Framework-Specific Rules (Effect-TS)

**Effect-TS Conventions:**
- **Service tags**: Use `Context.Tag()` for service definitions (`FederationLogger`, `FederationConfig`)
- **Layer creation**: Create layers using `Layer.effect()`, `Layer.succeed()`, `Layer.mergeAll()`
- **Effect composition**: Compose effects with `Effect.flatMap()`, `Effect.map()`, `Effect.catchTag()`
- **Exhaustive matching**: Always use `Match.exhaustive` for discriminated union error handling

**GraphQL/Federation Patterns:**
- **Schema-first**: Effect Schema is the single source of truth
- **AST conversion**: Use `ASTConversion.schemaToGraphQLType()` for Effect Schema → GraphQL types
- **Entity builders**: Use `FederationEntityBuilder` with fluent API pattern
- **Type-safe methods**: New type-safe methods prefixed with `withTypeSafe*` or suffixed with `Typed`

### Testing Rules

**Test Organization:**
- **Mirror structure**: Tests mirror source structure (`tests/unit/runtime/schema/types/` matches `src/runtime/schema/types/`)
- **Test file naming**: Use `*.test.ts` suffix (e.g., `inference.test.ts`)
- **Test types**: Unit tests (`tests/unit/`), integration tests (`tests/integration/`), property-based tests (`tests/property-based/`)

**Test Patterns:**
- **Property-based testing**: Use `fast-check` for type inference correctness validation
- **Effect-TS testing**: Use Effect Layers for test setup (`TestLayerLive`, `MockLoggerLive`)
- **Test harness**: Use `TestHarness` for federation testing scenarios
- **Coverage thresholds**: Lines 75%, Functions 60%, Branches 70%, Statements 75%

**Mock Usage:**
- **Layer mocking**: Mock at Layer level, not individual functions
- **Test layers**: Use `TestLayers` utilities for layer management in tests
- **Effect patterns**: Test effects using `Effect.runPromise()` or `Effect.provide()`

### Code Quality & Style Rules

**Linting/Formatting:**
- **ESLint rules**: Functional programming plugin enabled, TypeScript strict rules enforced
- **Prettier**: Automatic formatting on save, single quotes for strings
- **No `any` types**: ESLint warns on `any` usage - use `unknown` with guards instead
- **Prefer readonly**: Use `readonly` modifiers for immutable data structures

**Code Organization:**
- **File naming**: camelCase for single words (`inference.ts`), kebab-case for multi-word files
- **Namespace pattern**: Use namespace exports for related functionality
- **Barrel exports**: Every module directory has `index.ts` for clean imports
- **Code structure**: Imports → Types → Constants → Namespace/Class → Exported functions → Internal helpers

**Naming Conventions:**
- **Types/Interfaces**: PascalCase (`InferType`, `TypeInference`, `FederationEntity`)
- **Functions/Variables**: camelCase (`inferType`, `validateResolver`, `schemaAst`)
- **Constants**: SCREAMING_SNAKE_CASE (`MAX_RECURSION_DEPTH`, `DEFAULT_CACHE_SIZE`)
- **Type parameters**: Single letter with descriptive suffix (`TSchema`, `TInferred`, `TResolver`)

**Documentation Requirements:**
- **JSDoc**: All public APIs must have comprehensive JSDoc comments
- **Examples**: Include working code examples in JSDoc
- **Type documentation**: Document all parameters and return types
- **Error documentation**: Document all possible errors with `@throws` tags

### Development Workflow Rules

**Git/Repository:**
- **Pre-commit hooks**: Husky + lint-staged run ESLint and Prettier automatically
- **Validation script**: Run `bun run validate` before committing (typecheck + lint + test)

**Build Process:**
- **Dual format**: Build generates both ESM (`.js`) and CommonJS (`.cjs`) formats
- **Type definitions**: TypeScript declaration files (`.d.ts`) included in distribution
- **Tree-shaking**: Modular exports enable optimal tree-shaking

**Development Commands:**
- `bun run dev` - Development mode with watch
- `bun run typecheck` - Type checking only
- `bun run test:complete` - Comprehensive test suite
- `bun run validate` - Full validation (typecheck + lint + test)

### Critical Don't-Miss Rules

**Anti-Patterns to Avoid:**
- ❌ **Never use `any` types**: Public API must have zero `any` types - use `unknown` with type guards
- ❌ **Never use raw Promises**: All async operations must use `Effect.Effect` - no `async/await` or `Promise`
- ❌ **Never break namespace pattern**: New modules must follow namespace export pattern (`TypeInference`, not `typeInference`)
- ❌ **Never modify existing API**: Add new type-safe methods alongside existing, never change existing signatures
- ❌ **Never skip exhaustive matching**: Always use `Match.exhaustive` for error handling
- ❌ **Never use relative imports**: Use path aliases (`@runtime/*`) instead of relative paths when possible

**Edge Cases:**
- **Type inference**: Type utilities are compile-time only - never call them as runtime functions
- **Effect composition**: Always handle errors with `Effect.catchTag()` or `Effect.match()`
- **Layer dependencies**: Ensure Layer dependencies are provided before use
- **Schema AST**: Both AST conversion and type inference use same Schema AST structure

**Performance Considerations:**
- **Type inference caching**: Cache inferred types per schema AST hash for performance
- **Effect composition**: Use `pipe()` for efficient composition, avoid deep nesting
- **Layer composition**: Compose layers efficiently with `Layer.mergeAll()` for multiple services

**Security Rules:**
- **Input validation**: Always validate inputs using Effect Schema before processing
- **Error sanitization**: Don't leak sensitive data in error messages
- **Type guards**: Use proper type guards when converting `unknown` to specific types

---

## Usage Guidelines

**For AI Agents:**

- Read this file before implementing any code
- Follow ALL rules exactly as documented
- When in doubt, prefer the more restrictive option (e.g., use `Effect.Effect` over Promises)
- Update this file if new patterns emerge during implementation
- Refer to architecture document (`_bmad-output/architecture.md`) for detailed architectural decisions

**For Humans:**

- Keep this file lean and focused on agent needs
- Update when technology stack changes or new patterns emerge
- Review quarterly for outdated rules
- Remove rules that become obvious over time
- Add rules when common mistakes are discovered

**Key Reference Documents:**

- **Architecture**: `_bmad-output/architecture.md` - Complete architectural decisions and patterns
- **PRD**: `_bmad-output/prd.md` - Product requirements and functional specifications
- **Development Guide**: `_bmad-output/development-guide.md` - Setup and development workflow

---

**Last Updated:** 2025-12-19T07:31:50Z
**Status:** Complete and optimized for LLM context efficiency

