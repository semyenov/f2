---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8]
inputDocuments:
  - _bmad-output/prd.md
  - _bmad-output/index.md
  - _bmad-output/project-overview.md
  - _bmad-output/development-guide.md
  - _bmad-output/source-tree-analysis.md
workflowType: 'architecture'
lastStep: 8
status: 'complete'
completedAt: '2025-12-19T07:31:50Z'
project_name: 'f2'
user_name: 'Alexander'
date: '2025-12-19T07:31:50Z'
---

# 🏗️ Federation Framework Architecture

## Table of Contents

1. [Overview](#overview)
2. [Architectural Principles](#architectural-principles)
3. [Module Architecture](#module-architecture)
4. [Data Flow](#data-flow)
5. [Effect-TS Patterns](#effect-ts-patterns)
6. [Layer Composition](#layer-composition)
7. [Performance Architecture](#performance-architecture)
8. [Security Architecture](#security-architecture)
9. [Testing Architecture](#testing-architecture)
10. [Deployment Architecture](#deployment-architecture)

## Overview

The Federation Framework is a comprehensive Apollo Federation 2.x implementation built on Effect-TS, providing enterprise-grade GraphQL federation capabilities with a focus on type safety, functional programming, and developer experience.

### Key Architectural Decisions

1. **Effect-TS Foundation**: All async operations use Effect for composability and type-safe error handling
2. **Layered Architecture**: Clear separation between core, federation, and application layers
3. **Phantom Types**: Compile-time state validation in experimental features
4. **Facade Pattern**: Simplified API for developers unfamiliar with Effect-TS
5. **Cloud-Native**: Built for Kubernetes and multi-cloud deployment from the ground up

## Architectural Principles

### 1. Pure Functional Core

- All business logic is pure and referentially transparent
- Side effects are pushed to the edges using Effect
- Immutable data structures throughout

### 2. Type-Driven Development

- Types are the source of truth
- Phantom types prevent invalid states at compile time
- Zero `any` types in public APIs

### 3. Layered Dependency Injection

- Effect Layers provide compile-time dependency injection
- Clear separation between interface and implementation
- Testable by design with mock layer support

### 4. Error as Data

- Errors are first-class citizens with discriminated unions
- Exhaustive pattern matching ensures all errors are handled
- Rich error context for debugging

## Module Architecture

### Core Layer (`src/core/`)

The foundation layer providing essential types, builders, and services.

```mermaid
graph TB
    subgraph Core Layer
        Types[types.ts<br/>Branded Types]
        Errors[errors.ts<br/>Error Hierarchy]
        Builders[builders/<br/>Entity Builders]
        Services[services/<br/>Effect Layers]
        SchemaFirst[schema-first-patterns.ts<br/>Evolution Tools]

        Types --> Builders
        Errors --> Builders
        Services --> Builders
        SchemaFirst --> Builders
    end
```

**Key Components:**

- **types.ts**: Core type definitions with branded types for compile-time safety
- **errors.ts**: Comprehensive error hierarchy with discriminated unions
- **builders/**: Entity builders with varying strictness levels
- **services/**: Effect Layers for configuration, logging, and DI
- **schema-first-patterns.ts**: Schema evolution and migration tools

### Federation Layer (`src/federation/`)

Handles GraphQL federation-specific functionality.

```mermaid
graph TB
    subgraph Federation Layer
        Composer[composer.ts<br/>Schema Composition]
        Subgraph[subgraph.ts<br/>Service Registry]
        ErrorBoundaries[error-boundaries.ts<br/>Resilience]
        Performance[performance.ts<br/>Optimizations]
        Subscriptions[subscriptions.ts<br/>Real-time]
        Mesh[mesh.ts<br/>GraphQL Mesh]

        Subgraph --> Composer
        ErrorBoundaries --> Composer
        Performance --> Composer
        Subscriptions --> Composer
        Mesh --> Composer
    end
```

**Key Components:**

- **composer.ts**: Federated schema composition with hot reloading
- **subgraph.ts**: Service discovery and health monitoring
- **error-boundaries.ts**: Circuit breakers and fault tolerance
- **performance.ts**: Query plan caching and DataLoader batching
- **subscriptions.ts**: WebSocket-based subscriptions
- **mesh.ts**: GraphQL Mesh integration for legacy APIs

### Schema Layer (`src/schema/`)

Handles schema processing and AST conversion.

```mermaid
graph TB
    subgraph Schema Layer
        AST[ast.ts<br/>AST Conversion]
        EffectSchema[Effect Schema]
        GraphQLSchema[GraphQL Schema]

        EffectSchema --> AST
        AST --> GraphQLSchema
    end
```

### Experimental Layer (`src/experimental/`)

Advanced patterns with phantom types and ultra-strict validation.

```mermaid
graph TB
    subgraph Experimental Layer
        UltraStrict[strict.ts<br/>Ultra-Strict Builder]
        PhantomTypes[Phantom Types]
        StateValidation[Compile-time Validation]

        PhantomTypes --> UltraStrict
        StateValidation --> UltraStrict
    end
```

### Cloud Layer (`src/cloud/`)

Cloud-native deployment and orchestration.

```mermaid
graph TB
    subgraph Cloud Layer
        K8s[kubernetes.ts<br/>K8s Operator]
        MultiCloud[multi-cloud.ts<br/>Cloud Providers]
        Edge[edge.ts<br/>Edge Computing]

        K8s --> MultiCloud
        Edge --> MultiCloud
    end
```

### DevTools Layer (`src/devtools/`)

Development and debugging tools.

```mermaid
graph TB
    subgraph DevTools Layer
        Playground[playground.ts<br/>GraphQL IDE]
        Profiler[profiler.ts<br/>Performance]
        SchemaTools[schema-tools.ts<br/>Visualization]

        Profiler --> Playground
        SchemaTools --> Playground
    end
```

## Data Flow

### Entity Resolution Flow

```mermaid
sequenceDiagram
    participant Client
    participant Gateway
    participant Composer
    participant Subgraph
    participant Cache

    Client->>Gateway: GraphQL Query
    Gateway->>Composer: Parse & Plan
    Composer->>Cache: Check Query Plan

    alt Cache Hit
        Cache-->>Composer: Cached Plan
    else Cache Miss
        Composer->>Composer: Generate Plan
        Composer->>Cache: Store Plan
    end

    Composer->>Subgraph: Execute Plan
    Subgraph->>Subgraph: Resolve Entities
    Subgraph-->>Composer: Entity Data
    Composer->>Composer: Merge Results
    Composer-->>Gateway: Combined Result
    Gateway-->>Client: GraphQL Response
```

### Error Handling Flow

```mermaid
graph TB
    Operation[Operation] --> Effect[Effect Execution]
    Effect --> Success[Success Path]
    Effect --> Error[Error Path]

    Error --> Match[Pattern Match]
    Match --> ValidationError[Validation Error]
    Match --> FederationError[Federation Error]
    Match --> CircuitBreakerError[Circuit Breaker]

    ValidationError --> UserMessage[User Message]
    FederationError --> Retry[Retry Logic]
    CircuitBreakerError --> Fallback[Fallback Value]
```

## Effect-TS Patterns

### Effect Composition

```typescript
// All operations return Effect
type Operation<A> = Effect.Effect<A, DomainError, Requirements>

// Compose operations with pipe
const composed = pipe(
  validateInput(data),
  Effect.flatMap(fetchEntity),
  Effect.flatMap(enrichEntity),
  Effect.catchTag('ValidationError', handleValidation)
)
```

### Layer Architecture

```typescript
// Define service interfaces
interface Logger {
  readonly log: (message: string) => Effect.Effect<void>
}

// Implement as layers
const LoggerLive = Layer.succeed(Logger, { log: msg => Console.log(msg) })

// Compose layers
const AppLayer = Layer.mergeAll(LoggerLive, ConfigLive, DatabaseLive)
```

### Error Handling

```typescript
// Discriminated union for errors
type DomainError = ValidationError | FederationError | CompositionError

// Exhaustive pattern matching
const handleError = (error: DomainError) =>
  Match.value(error).pipe(
    Match.tag('ValidationError', e => `Invalid ${e.field}: ${e.message}`),
    Match.tag('FederationError', e => `Federation failed: ${e.message}`),
    Match.exhaustive
  )
```

## Layer Composition

### Production Layer Stack

```mermaid
graph BT
    App[Application]
    Facade[Facade Layer]
    Federation[Federation Layer]
    Core[Core Services]
    Infra[Infrastructure]

    Infra --> Core
    Core --> Federation
    Federation --> Facade
    Facade --> App
```

### Layer Dependencies

```typescript
// Core layers
export const CoreServicesLive = Layer.mergeAll(
  FederationLoggerLive,
  FederationConfigLive,
  MetricsCollectorLive
)

// Federation layers
export const FederationLayerLive = Layer.mergeAll(
  FederationComposerLive,
  SubgraphRegistryLive,
  ErrorBoundaryLive
).pipe(Layer.provide(CoreServicesLive))

// Production composition
export const ProductionLayerLive = Layer.mergeAll(
  FederationLayerLive,
  PerformanceOptimizationsLive,
  CircuitBreakerLive
)
```

## Performance Architecture

### Query Plan Caching

```mermaid
graph LR
    Query[GraphQL Query] --> Hash[Query Hash]
    Hash --> Cache{Cache Lookup}
    Cache -->|Hit| Plan[Cached Plan]
    Cache -->|Miss| Generate[Generate Plan]
    Generate --> Store[Store in Cache]
    Store --> Plan
    Plan --> Execute[Execute]
```

**Optimization Strategies:**

1. **LRU with Batch Eviction**: 10% batch eviction for 40% faster cache operations
2. **Pre-calculated Hashes**: Query hashes computed at parse time
3. **Tiered Caching**: Memory → Redis → Database

### DataLoader Batching

```typescript
// Adaptive batching configuration
const dataLoaderConfig = {
  maxBatchSize: 100,
  batchWindow: Duration.millis(10),
  adaptiveBatching: true,

  // Dynamic adjustment based on load
  adjustBatchSize: (metrics: BatchMetrics) => {
    if (metrics.avgLatency > 100) {
      return Math.max(50, config.maxBatchSize - 10)
    }
    return Math.min(200, config.maxBatchSize + 10)
  },
}
```

### Connection Pooling

```mermaid
graph TB
    subgraph Connection Pool
        Active[Active: 10]
        Idle[Idle: 5]
        Pending[Pending: 2]
    end

    Request[Request] --> Pool{Pool Check}
    Pool -->|Available| Active
    Pool -->|Full| Pending
    Active --> Response[Response]
    Response --> Idle
```

## Security Architecture

### Security Layers

```mermaid
graph TB
    subgraph Security
        Input[Input Validation]
        Auth[Authentication]
        AuthZ[Authorization]
        Sanitize[Error Sanitization]
        Audit[Audit Logging]

        Input --> Auth
        Auth --> AuthZ
        AuthZ --> Sanitize
        Sanitize --> Audit
    end
```

### Security Patterns

1. **Input Validation**: Effect Schema validation on all inputs
2. **Error Sanitization**: Remove sensitive data from error messages
3. **Circuit Breakers**: Prevent cascade failures
4. **Rate Limiting**: Per-client request throttling
5. **Audit Logging**: Complete request/response tracking

## Testing Architecture

### Test Pyramid

```mermaid
graph TB
    subgraph Test Pyramid
        E2E[E2E Tests<br/>10%]
        Integration[Integration Tests<br/>30%]
        Unit[Unit Tests<br/>60%]

        Unit --> Integration
        Integration --> E2E
    end
```

### Test Harness Architecture

```typescript
// Test harness with fluent API
const harness = TestHarness.create()
  .withEntity(userEntity)
  .withMockService('users', mockData)
  .withLatency(Duration.millis(50))
  .build()

// Layered test setup
const TestLayerLive = Layer.mergeAll(MockSubgraphRegistryLive, TestLoggerLive, TestConfigLive)
```

### Property-Based Testing

```typescript
// Generate random valid entities
const entityGen = fc.record({
  id: fc.uuid(),
  name: fc.string(),
  email: fc.emailAddress(),
})

// Property: All valid entities should compose
fc.assert(
  fc.property(entityGen, async entity => {
    const result = await compose([entity])
    return result.success === true
  })
)
```

## Deployment Architecture

### Kubernetes Architecture

```mermaid
graph TB
    subgraph Kubernetes Cluster
        subgraph Namespace: federation
            Gateway[Gateway Pod<br/>Replicas: 3]
            Users[Users Subgraph<br/>Replicas: 2]
            Products[Products Subgraph<br/>Replicas: 2]

            Service[Service<br/>Load Balancer]
            ConfigMap[ConfigMap<br/>Configuration]
            Secret[Secret<br/>Credentials]

            Service --> Gateway
            ConfigMap --> Gateway
            Secret --> Gateway
            Gateway --> Users
            Gateway --> Products
        end

        HPA[HorizontalPodAutoscaler]
        PDB[PodDisruptionBudget]

        HPA --> Gateway
        PDB --> Gateway
    end
```

### Multi-Cloud Strategy

```mermaid
graph LR
    subgraph AWS
        EKS[EKS Cluster]
        CloudFront[CloudFront CDN]
    end

    subgraph GCP
        GKE[GKE Cluster]
        CloudCDN[Cloud CDN]
    end

    subgraph Azure
        AKS[AKS Cluster]
        FrontDoor[Front Door]
    end

    LoadBalancer[Global Load Balancer]
    LoadBalancer --> AWS
    LoadBalancer --> GCP
    LoadBalancer --> Azure
```

### CI/CD Pipeline

```mermaid
graph LR
    Code[Code Push] --> Test[Test Suite]
    Test --> Build[Build Image]
    Build --> Scan[Security Scan]
    Scan --> Deploy[Deploy Staging]
    Deploy --> E2E[E2E Tests]
    E2E --> Prod[Deploy Production]
    Prod --> Monitor[Monitor]
```

## Module Dependency Graph

```mermaid
graph TB
    subgraph Application
        UserCode[User Application]
    end

    subgraph Framework
        Facade[Facade API]
        CLI[CLI Tools]
        Testing[Testing Utils]
        DevTools[DevTools]

        Core[Core]
        Federation[Federation]
        Schema[Schema]
        Experimental[Experimental]
        Cloud[Cloud]
    end

    subgraph External
        Effect[Effect-TS]
        GraphQL[GraphQL]
        Apollo[Apollo Federation]
    end

    UserCode --> Facade
    UserCode --> CLI
    UserCode --> Testing
    UserCode --> DevTools

    Facade --> Core
    Facade --> Federation

    CLI --> Core
    CLI --> Federation

    Testing --> Core
    Testing --> Federation

    DevTools --> Federation
    DevTools --> Schema

    Federation --> Core
    Federation --> Schema

    Experimental --> Core

    Cloud --> Federation
    Cloud --> Core

    Core --> Effect
    Federation --> GraphQL
    Federation --> Apollo
```

## Configuration Architecture

### Environment-Based Configuration

```typescript
// Configuration layers by environment
const ConfigLayer = Match.value(process.env.NODE_ENV).pipe(
  Match.when('production', () => ProductionConfigLive),
  Match.when('staging', () => StagingConfigLive),
  Match.when('development', () => DevelopmentConfigLive),
  Match.orElse(() => DefaultConfigLive)
)
```

### Feature Flags

```typescript
// Feature flag system
interface FeatureFlags {
  readonly ultraStrictMode: boolean
  readonly enableProfiling: boolean
  readonly experimentalFeatures: boolean
}

const FeatureFlagsLive = Layer.succeed(FeatureFlags, {
  ultraStrictMode: process.env.ULTRA_STRICT === 'true',
  enableProfiling: process.env.PROFILING === 'true',
  experimentalFeatures: process.env.EXPERIMENTAL === 'true',
})
```

## Monitoring & Observability

### Metrics Collection

```mermaid
graph TB
    subgraph Metrics
        Counters[Request Counters]
        Histograms[Latency Histograms]
        Gauges[Connection Gauges]

        Counters --> Prometheus
        Histograms --> Prometheus
        Gauges --> Prometheus

        Prometheus --> Grafana
    end
```

### Distributed Tracing

```mermaid
sequenceDiagram
    participant Client
    participant Gateway
    participant UserService
    participant ProductService

    Client->>Gateway: Request [trace-id: 123]
    Gateway->>UserService: Fetch User [parent: 123]
    Gateway->>ProductService: Fetch Products [parent: 123]
    UserService-->>Gateway: User Data [span: 456]
    ProductService-->>Gateway: Product Data [span: 789]
    Gateway-->>Client: Response [trace: 123]
```

## Best Practices

### 1. Effect-TS Patterns

- Always use Effect for async operations
- Prefer pipe over nested operations
- Use Layer for dependency injection
- Handle errors with discriminated unions

### 2. Type Safety

- No `any` types in public APIs
- Use branded types for domain concepts
- Leverage phantom types for compile-time validation
- Prefer type inference over explicit types

### 3. Performance

- Enable query plan caching in production
- Use DataLoader for N+1 query prevention
- Implement circuit breakers for external services
- Monitor and adjust batch sizes based on load

### 4. Testing

- Write tests at the appropriate level (unit/integration/E2E)
- Use TestHarness for federation testing
- Leverage property-based testing for edge cases
- Mock at the Layer level, not individual functions

### 5. Deployment

- Use Kubernetes for orchestration
- Implement health checks and readiness probes
- Configure HPA for auto-scaling
- Use PodDisruptionBudgets for availability

## Future Architecture Considerations

### Planned Enhancements

1. **Federation 3.0 Support**: Progressive @override, @authenticated directive
2. **WASM Integration**: Edge computing with WebAssembly
3. **AI-Powered Optimization**: ML-based query plan optimization
4. **Distributed Caching**: Redis Cluster integration
5. **Event Sourcing**: CQRS patterns for state management

### Scaling Considerations

1. **Horizontal Scaling**: Stateless design enables linear scaling
2. **Geographic Distribution**: Multi-region deployment support
3. **Cache Hierarchies**: L1 (memory) → L2 (Redis) → L3 (database)
4. **Query Complexity Analysis**: Prevent expensive queries
5. **Resource Quotas**: Per-client resource limitations

## Conclusion

The Federation Framework architecture is designed for:

- **Type Safety**: Compile-time validation and zero runtime errors
- **Performance**: Optimized caching and batching strategies
- **Scalability**: Cloud-native design with horizontal scaling
- **Developer Experience**: Multiple API levels from simple to advanced
- **Production Readiness**: Built-in resilience and monitoring

The layered architecture with Effect-TS provides a solid foundation for building enterprise-grade federated GraphQL services while maintaining flexibility for future enhancements.

## Project Context Analysis

### Requirements Overview

**Functional Requirements:**

The enhancement introduces 60 functional requirements across 9 categories, focusing on automatic type inference from Effect Schema and compile-time resolver validation. Core capabilities include:

- **Type Derivation Pipeline**: Direct Effect Schema AST → TypeScript types conversion (FR1-FR7), eliminating manual type definitions and GraphQL SDL intermediate steps
- **Compile-Time Validation**: Resolver type checking at compile time (FR8-FR15), catching type mismatches before runtime
- **Developer Experience**: Full IDE integration with autocomplete, go-to-definition, and actionable error messages (FR16-FR22)
- **Schema Evolution**: Automatic breaking change detection when schemas evolve (FR23-FR27)
- **Migration Support**: CLI tooling for incremental migration from existing patterns (FR28-FR35)
- **Framework Integration**: Multi-API layer support (simple facade, standard, advanced) with backward compatibility (FR36-FR43, FR56-FR60)

**Non-Functional Requirements:**

Critical NFRs driving architectural decisions:

- **Compile-Time Performance**: <5s overhead for <100 entities, <30s for <500 entities (NFR-P1)
- **Type Inference Performance**: <100ms per entity derivation, linear memory scaling (NFR-P2)
- **Type Safety Quality**: 95%+ inference coverage, zero `any` types, 100% compile-time validation (NFR-TS1-TS3)
- **Developer Experience**: Clear error messages, <500ms IDE autocomplete, 100% JSDoc coverage (NFR-DX1-DX3)
- **Integration Compatibility**: TypeScript LSP compatibility, multi-package-manager support, multi-runtime support (NFR-I1-I3)
- **Reliability**: Deterministic type inference, backward compatibility, 80%+ migration tool accuracy (NFR-R1-R3)

**Scale & Complexity:**

- **Primary domain**: TypeScript library/framework enhancement (developer tool)
- **Complexity level**: Medium (brownfield enhancement to existing @cqrs/federation framework)
- **Estimated architectural components**: 
  - Type derivation engine (AST → TypeScript types)
  - Compile-time validation infrastructure
  - IDE integration layer (TypeScript LSP compatibility)
  - Migration tooling (code analysis and transformation)
  - API compatibility layer (backward compatibility support)

### Technical Constraints & Dependencies

**Technology Stack Constraints:**
- TypeScript 5.9+ (advanced type system features required)
- Effect-TS 3.17+ (Schema AST structure and patterns)
- GraphQL 16.11+ (SDL output validation)
- Apollo Federation 2.x (federation directive support)

**Performance Constraints:**
- Type derivation must complete in <100ms per entity (p95)
- Memory usage must scale linearly with schema size
- Compile-time overhead must not exceed 5s for typical schemas (<100 entities)
- IDE responsiveness must remain acceptable (<500ms autocomplete)

**Compatibility Constraints:**
- Must maintain existing `FederationEntityBuilder` API contract
- Must support incremental migration (per-entity opt-in)
- Must work with standard TypeScript Language Server
- Must support ESM and CommonJS module formats

**Integration Constraints:**
- Type inference must be compatible with TypeScript compiler API
- Error messages must integrate with TypeScript's error reporting
- Autocomplete must work with standard TypeScript LSP clients
- Migration tooling must analyze TypeScript AST without breaking existing code

### Cross-Cutting Concerns Identified

**Type System Integration:**
- Deep integration with TypeScript's type system for compile-time validation
- Type inference algorithms that handle Effect Schema AST nuances
- Type-level utilities for preserving branded types and refinements

**AST Transformation:**
- Effect Schema AST parsing and analysis
- TypeScript type generation from AST nodes
- GraphQL SDL alignment validation

**Compile-Time Validation Infrastructure:**
- Resolver signature validation against schema-derived types
- Breaking change detection when schemas evolve
- Type mismatch error generation with actionable messages

**IDE Integration:**
- TypeScript Language Server Protocol compatibility
- Autocomplete type inference and caching
- Go-to-definition navigation from resolvers to schemas

**Migration Tooling:**
- Code analysis for existing resolver patterns
- Automatic transformation for common patterns (80%+ target)
- Incremental migration support with progress tracking

**Backward Compatibility:**
- API versioning strategy for existing `FederationEntityBuilder`
- Mixed old/new pattern support during migration
- Gradual adoption path without breaking changes

## Starter Template Evaluation

### Primary Technology Domain

TypeScript library/framework enhancement (developer tool) - brownfield project with existing infrastructure.

### Starter Options Considered

**Not Applicable** - This is an enhancement to an existing library. The project already has:
- Complete build infrastructure (tsdown)
- Testing setup (Vitest with property-based testing)
- Code quality tools (ESLint, Prettier)
- Documentation generation (TypeDoc)
- Modular architecture with clear layer separation

### Selected Foundation: Existing Project Infrastructure

**Rationale for Selection:**

The project is already initialized with a production-ready TypeScript library setup. The enhancement adds type inference capabilities without changing the core infrastructure. The existing foundation provides:

1. **Build System**: tsdown for ESM/CJS dual builds with tree-shaking
2. **Testing**: Vitest with Effect-TS compatibility and property-based testing
3. **Code Quality**: ESLint with functional programming rules, Prettier formatting
4. **Architecture**: Layered structure (runtime, federation, infrastructure, API, tooling)
5. **Distribution**: Modular exports with tree-shaking support

**No Initialization Command Needed** - Project is already set up and operational.

**Architectural Decisions Provided by Existing Foundation:**

**Language & Runtime:**
- TypeScript 5.9+ with strict mode enabled
- Effect-TS 3.17+ for functional programming patterns
- GraphQL 16.11+ for GraphQL specification support
- Apollo Federation 2.x for federation capabilities

**Build Tooling:**
- tsdown for ESM/CJS dual format builds
- Tree-shaking enabled for optimal bundle sizes
- Multiple entry points for modular exports
- Type definitions included in distribution

**Testing Framework:**
- Vitest 3.2+ with Effect-TS compatibility
- fast-check 4.2+ for property-based testing
- happy-dom for lightweight test environment
- Coverage reporting with @vitest/coverage-v8

**Code Organization:**
- Layered architecture: runtime → federation → infrastructure → API → tooling
- Barrel exports (`index.ts`) for clean import paths
- Modular structure enabling tree-shaking
- Clear separation of concerns across layers

**Development Experience:**
- Hot reloading via Bun watch mode
- TypeScript strict mode for maximum type safety
- ESLint with functional programming rules
- Prettier for consistent code formatting
- Husky + lint-staged for pre-commit hooks
- TypeDoc for API documentation generation

**Note:** The type inference enhancement will integrate with this existing foundation, adding new modules for type derivation and compile-time validation without disrupting the current architecture.

## Core Architectural Decisions

### Decision Priority Analysis

**Critical Decisions (Block Implementation):**
- Type derivation architecture and module structure
- Compile-time validation strategy
- API extension pattern for backward compatibility
- Type inference algorithm approach

**Important Decisions (Shape Architecture):**
- IDE integration approach
- Performance optimization strategy
- Error message generation

**Deferred Decisions (Post-MVP):**
- Migration tooling architecture (not needed - work-in-progress project with no users)
- Advanced GraphQL feature type inference (unions, interfaces)
- IDE plugin development
- Visual documentation generators
- Incremental type checking for large schemas

### Type Derivation Architecture

**Decision: Separate Type-Level Utilities Module**

**Selected Approach:** Create new module `src/runtime/schema/types/` dedicated to TypeScript type inference, separate from GraphQL AST conversion.

**Rationale:**
- Clear separation of concerns: AST conversion (`ast.ts`) handles Effect Schema → GraphQL types, type inference (`types.ts`) handles Effect Schema → TypeScript types
- Follows existing layered architecture pattern
- Type utilities can be reused independently
- Easier to test and maintain type inference logic separately
- Aligns with PRD requirement for direct Schema AST → TypeScript types (FR2)

**Module Structure:**
```
src/runtime/schema/
├── ast/
│   └── ast.ts          # Existing: Effect Schema → GraphQL types
├── types/               # New: Effect Schema → TypeScript types
│   ├── inference.ts    # Type inference engine
│   ├── utilities.ts    # Type-level utilities (InferType, InferInput, etc.)
│   └── index.ts        # Barrel exports
└── index.ts            # Updated exports
```

**Key Components:**
- `inference.ts`: Core type inference algorithms using TypeScript conditional types and mapped types
- `utilities.ts`: Public type helpers (`InferType<Schema>`, `InferInput<Schema>`, `InferResolverArgs`, `InferResolverReturn`)
- Pattern matching over Effect Schema AST nodes (similar to existing AST conversion)

**Version:** TypeScript 5.9+ (leverages advanced type system features)

**Affects:** All type-safe resolver implementations, entity builder enhancements, migration tooling

### Compile-Time Validation Strategy

**Decision: TypeScript Type System Integration with Conditional Types**

**Selected Approach:** Use TypeScript's type system with conditional types, mapped types, and template literal types to validate resolver signatures at compile time.

**Rationale:**
- Leverages TypeScript's built-in type checking (no runtime overhead)
- Integrates seamlessly with TypeScript Language Server for IDE support
- Type errors surface as standard TypeScript compile errors
- No additional tooling required beyond TypeScript compiler
- Aligns with PRD requirement for compile-time validation (FR8-FR15)

**Validation Mechanisms:**
1. **Resolver Return Type Validation**: Conditional types check that resolver return types match schema field types structurally
2. **Required Field Coverage**: Mapped types validate that all required schema fields have resolvers or explicit markers
3. **Argument Type Inference**: Template literal types extract argument types from GraphQL query/mutation definitions
4. **Breaking Change Detection**: Type-level utilities detect when schema changes break resolver compatibility

**Implementation Pattern:**
```typescript
// Type-level validation using conditional types
type ValidateResolverReturn<
  TResolver extends FieldResolver,
  TSchema extends Schema.Schema
> = TResolver extends (...args: any[]) => infer R
  ? R extends InferType<TSchema>
    ? TResolver
    : never  // Type error if return type doesn't match
  : never
```

**Version:** TypeScript 5.9+ (requires advanced type features)

**Affects:** Entity builder type-safe methods, resolver type checking, IDE autocomplete

### API Extension Pattern

**Decision: Parallel API Methods with Type Inference**

**Selected Approach:** Add new type-safe methods alongside existing `FederationEntityBuilder` methods, maintaining full backward compatibility.

**Rationale:**
- Preserves existing API contract (FR56-FR60)
- Enables incremental migration (FR31)
- Supports mixed old/new patterns during transition (FR58)
- New methods use same builder pattern but with automatic type inference
- Clear migration path: developers opt-in per entity

**API Design:**
```typescript
// Existing API (unchanged)
class FederationEntityBuilder {
  withReferenceResolver(resolver: EntityReferenceResolver): this
  // ... existing methods
}

// New type-safe API (added alongside)
class FederationEntityBuilder {
  // Type-safe version with automatic inference
  withTypeSafeReferenceResolver<
    TInferred extends InferType<TSchema>
  >(resolver: (ref: InferReference<TSchema>, ctx: TContext) => Effect.Effect<TInferred>): this
  
  // Existing method remains available
  withReferenceResolver(resolver: EntityReferenceResolver): this
}
```

**Migration Strategy:**
- New methods prefixed or suffixed to indicate type-safe variant (e.g., `withTypeSafe*` or `*Typed`)
- Type inference happens automatically when using new methods
- Existing code continues to work without changes
- Gradual opt-in per entity/resolver

**Version:** Maintains compatibility with existing Effect-TS 3.17+ patterns

**Affects:** Entity builder API, resolver implementations, migration tooling

### Migration Tooling Architecture

**Decision: Not Required - Work-in-Progress Project**

**Selected Approach:** Migration tooling is not needed for this project as it is a work-in-progress with no existing users or production codebase requiring migration.

**Rationale:**
- Project is in active development with no production users
- No existing codebase requiring migration from old patterns
- Can adopt type-safe patterns directly in new code
- Reduces implementation complexity and maintenance burden
- Focus development effort on core type inference features

**Note:** Migration tooling requirements (FR28-FR35) from the PRD are deferred. If migration needs arise in the future, tooling can be added as a separate enhancement.

**Affects:** Implementation scope reduced, focus on core type inference and validation features

### IDE Integration Approach

**Decision: Leverage TypeScript Language Server (No Custom Integration)**

**Selected Approach:** Rely entirely on TypeScript Language Server for IDE features - no custom plugins or extensions required.

**Rationale:**
- TypeScript LSP provides autocomplete, type hints, and error reporting automatically
- Works with all major IDEs (VS Code, WebStorm, Neovim) without additional setup
- No maintenance burden of custom IDE plugins
- Type inference happens at compile time, LSP picks it up automatically
- Aligns with PRD requirement for IDE integration (FR16-FR22, NFR-DX2)

**How It Works:**
- Type inference utilities generate TypeScript types from Effect Schema
- TypeScript compiler validates resolver signatures against inferred types
- TypeScript Language Server provides IDE features automatically:
  - Autocomplete for resolver arguments and return types
  - Type hints and inline documentation
  - Go-to-definition navigation
  - Compile-time error reporting

**No Custom Integration Needed:**
- Type inference produces standard TypeScript types
- TypeScript LSP handles all IDE features
- Error messages are standard TypeScript errors (can be enhanced with JSDoc)

**Future Enhancement (Post-MVP):**
- Optional VS Code extension for enhanced GraphQL schema visualization
- Custom error message formatting (still using TypeScript errors)

**Version:** Works with any IDE supporting TypeScript Language Server

**Affects:** Developer experience, autocomplete accuracy, error message quality

### Performance Optimization Strategy

**Decision: Type Inference Caching with Incremental Updates**

**Selected Approach:** Implement caching for type inference results with incremental invalidation on schema changes.

**Rationale:**
- Meets NFR-P2 requirement: <100ms per entity type derivation
- Reduces repeated computation for same schemas
- Linear memory scaling (NFR-P2)
- Maintains compile-time performance targets (NFR-P1)

**Caching Strategy:**
1. **Type Inference Cache**: Cache inferred types per schema AST hash
2. **Cache Invalidation**: Invalidate on schema changes (detected via AST comparison)
3. **Memory Management**: LRU eviction for large schemas
4. **Incremental Checking**: Only re-check changed entities during development

**Implementation:**
- Cache key: Schema AST hash + context (input/output, branded types)
- Cache storage: In-memory Map during compilation
- Cache hit optimization: 80%+ hit rate target (NFR-P2)

**Version:** TypeScript 5.9+ compiler API for incremental type checking

**Affects:** Compile-time performance, IDE responsiveness, memory usage

### Decision Impact Analysis

**Implementation Sequence:**

1. **Phase 1: Type Inference Foundation**
   - Create `src/runtime/schema/types/` module
   - Implement core type inference algorithms
   - Add type utility helpers (`InferType`, `InferInput`)

2. **Phase 2: Compile-Time Validation**
   - Add type-safe methods to `FederationEntityBuilder`
   - Implement resolver type validation
   - Add breaking change detection

3. **Phase 3: Documentation & Examples**
   - Update TypeDoc with type inference examples
   - Create usage guides and examples
   - Add troubleshooting documentation

**Cross-Component Dependencies:**

- **Type Inference** → **Entity Builder**: Type inference provides types for builder methods
- **Type Inference** → **IDE Integration**: Inferred types enable IDE features automatically
- **Compile-Time Validation** → **Error Messages**: Validation generates TypeScript errors

**Backward Compatibility Guarantees:**

- Existing `FederationEntityBuilder` API remains unchanged
- New type-safe methods added alongside (not replacing)
- Can adopt type-safe patterns directly in new code (no migration needed)

## Implementation Patterns & Consistency Rules

### Pattern Categories Defined

**Critical Conflict Points Identified:**
15+ areas where AI agents could make different choices when implementing type inference features

### Naming Patterns

**Type Inference Module Naming Conventions:**

**Module Names:**
- Type inference module: `src/runtime/schema/types/` (not `type-inference/`, `inference/`, or `type-utils/`)
- Core inference file: `inference.ts` (not `type-inference.ts` or `infer.ts`)
- Type utilities file: `utilities.ts` (not `utils.ts` or `helpers.ts`)

**Namespace Pattern:**
- Follow existing pattern: Use namespace exports (e.g., `TypeInference` namespace, similar to `ASTConversion`)
- Namespace naming: `TypeInference` (PascalCase, singular noun)
- Example:
  ```typescript
  export namespace TypeInference {
    export const inferType = <TSchema extends Schema.Schema>(schema: TSchema): InferType<TSchema> => { ... }
    export const inferInput = <TSchema extends Schema.Schema>(schema: TSchema): InferInput<TSchema> => { ... }
  }
  ```

**Type Utility Naming:**
- Public type helpers: PascalCase with descriptive names
  - `InferType<TSchema>` (not `InferSchemaType` or `SchemaType`)
  - `InferInput<TSchema>` (not `InferInputType` or `InputType`)
  - `InferResolverArgs<TSchema>` (not `ResolverArgs` or `Args`)
  - `InferResolverReturn<TSchema>` (not `ResolverReturn` or `Return`)
- Internal type utilities: Prefix with `_` if not exported (e.g., `_InternalTypeHelper`)

**Function Naming:**
- Type inference functions: camelCase, verb-based
  - `inferType()` (not `getType()` or `deriveType()`)
  - `inferInput()` (not `getInput()` or `deriveInput()`)
  - `validateResolverType()` (not `checkResolverType()` or `verifyResolverType()`)

**API Method Naming:**
- Type-safe builder methods: Prefix with `withTypeSafe` or suffix with `Typed`
  - `withTypeSafeReferenceResolver()` (new type-safe variant)
  - `withReferenceResolver()` (existing method, unchanged)
  - Alternative: `withReferenceResolverTyped()` if prefix becomes verbose

**File Naming:**
- Source files: kebab-case for multi-word files, camelCase for single words
  - `type-inference.ts` (if needed as separate file)
  - `inference.ts` (preferred for main file)
  - `utilities.ts` (not `utils.ts`)

**Code Naming Conventions:**

**Variables:**
- camelCase for variables and function parameters
- Descriptive names: `schemaAst`, `inferredType`, `resolverSignature` (not `ast`, `type`, `sig`)

**Constants:**
- SCREAMING_SNAKE_CASE for module-level constants
- Example: `MAX_TYPE_DEPTH = 10`, `DEFAULT_CACHE_SIZE = 100`

**Type Parameters:**
- Single letter with descriptive suffix: `TSchema`, `TInferred`, `TResolver` (not `T`, `S`, `R`)
- Generic constraints clearly named: `TSchema extends Schema.Schema`

### Structure Patterns

**Project Organization:**

**Module Structure:**
- Type inference code: `src/runtime/schema/types/`
  - `inference.ts` - Core type inference algorithms
  - `utilities.ts` - Public type utility exports (`InferType`, `InferInput`, etc.)
  - `index.ts` - Barrel exports
- CLI tooling: `src/tooling/cli/` (existing, no migration commands needed)

**Test Organization:**
- Tests mirror source structure: `tests/unit/runtime/schema/types/`
- Test file naming: `*.test.ts` suffix (e.g., `inference.test.ts`, `utilities.test.ts`)
- Property-based tests: `tests/property-based/type-inference.test.ts`
- Integration tests: `tests/integration/type-inference.test.ts`

**File Structure Patterns:**

**Module Exports:**
- Use barrel exports (`index.ts`) for clean import paths
- Export pattern: Namespace exports for related functionality
  ```typescript
  // src/runtime/schema/types/index.ts
  export * from './inference.js'
  export * from './utilities.js'
  ```

**Import Organization:**
- Group imports: External → Internal barrel → Relative
  ```typescript
  // External dependencies
  import * as Schema from 'effect/Schema'
  import type { Effect } from 'effect'
  
  // Internal barrel exports
  import { ErrorFactory } from '@runtime/core'
  
  // Relative imports (avoid when possible)
  import { helper } from './helpers.js'
  ```

**Code Organization Within Files:**
1. Imports (external → internal → relative)
2. Type definitions and interfaces
3. Constants
4. Namespace/class definitions
5. Exported functions
6. Internal helper functions

### Format Patterns

**Type Utility API Design:**

**Type Parameter Format:**
- Type utilities use generic type parameters, not function parameters
- Pattern: `type InferType<TSchema extends Schema.Schema> = ...`
- Not: `function inferType<TSchema>(schema: TSchema): Type` (runtime function)

**Type Helper Usage Pattern:**
```typescript
// Correct: Type-level utility
type UserType = InferType<typeof UserSchema>

// Incorrect: Runtime function call
const userType = inferType(UserSchema) // Wrong - types are compile-time only
```

**Error Message Formats:**

**TypeScript Error Messages:**
- Leverage TypeScript's built-in error messages
- Enhance with JSDoc comments for context
- Pattern: Clear, actionable error messages referencing schema location

**Migration Tool Output Format:**
- Not applicable - migration tooling not required for this project

**API Response Formats:**

**CLI Output (General):**
- Success: Exit code 0, summary to stdout
- Errors: Exit code 1, detailed errors to stderr
- Progress: Use progress indicators for long operations (if CLI tools added in future)

### Communication Patterns

**Type Inference API Patterns:**

**Namespace Pattern:**
- Use namespace exports for related type inference functions
- Pattern matches existing `ASTConversion` namespace
- Example:
  ```typescript
  export namespace TypeInference {
    export type InferType<TSchema extends Schema.Schema> = ...
    export type InferInput<TSchema extends Schema.Schema> = ...
    export const validateResolver = <TResolver, TSchema>(...) => ...
  }
  ```

**Builder Pattern Extension:**
- New type-safe methods follow existing builder pattern
- Fluent interface: Methods return `this` for chaining
- Pattern:
  ```typescript
  class FederationEntityBuilder {
    withTypeSafeReferenceResolver<TInferred>(resolver: ...): this {
      // Implementation
      return this
    }
  }
  ```

**Error Handling Patterns:**

**Type Inference Errors:**
- Use TypeScript's type system for compile-time errors
- Runtime errors: Use existing `ErrorFactory` pattern
- Pattern: `ErrorFactory.typeInference(message, code)` (if needed)

**Validation Error Reporting:**
- Compile-time: TypeScript errors with clear messages
- Runtime: Effect-based error handling (existing pattern)
- Migration tool: Structured error reports with suggestions

**Logging Patterns:**
- Use Effect-TS logging services (existing pattern)
- Log type inference performance metrics
- Log migration progress and results

### Process Patterns

**Type Inference Process:**

**Inference Algorithm Pattern:**
1. Extract Schema AST
2. Pattern match over AST nodes (exhaustive matching)
3. Map AST nodes to TypeScript types using conditional types
4. Cache results for performance
5. Return inferred type

**Validation Process Pattern:**
1. Infer expected types from schema
2. Extract resolver signature types
3. Compare using TypeScript's structural typing
4. Generate compile-time errors if mismatch

**Migration Process Pattern:**
- Not applicable - project is work-in-progress with no migration needs
- New code can adopt type-safe patterns directly

**Error Handling Patterns:**

**Compile-Time Errors:**
- Let TypeScript compiler handle type errors
- Enhance with JSDoc for better error context
- Pattern: Clear type error messages referencing schema

**Runtime Errors:**
- Use existing Effect-TS error handling patterns
- Pattern: `Effect.fail(ErrorFactory.typeInference(...))` if runtime errors needed

**CLI Tool Errors (General):**
- Structured error reports (if CLI tools added in future)
- Actionable suggestions for fixes
- Exit codes: 0 (success), 1 (errors found), 2 (tool error)

**Loading State Patterns:**

**CLI Tool Progress (General):**
- Show progress indicators for long operations (if CLI tools added in future)
- Pattern: `[████████░░] 80% - Processing...`
- Provide estimated time remaining

### Enforcement Guidelines

**All AI Agents MUST:**

1. **Follow Namespace Pattern**: Use namespace exports (`TypeInference`) for type inference functionality, matching `ASTConversion` pattern

2. **Use Consistent Naming**: 
   - Type utilities: `InferType`, `InferInput` (PascalCase)
   - Functions: `inferType`, `validateResolver` (camelCase)
   - Files: `inference.ts`, `utilities.ts` (not `type-inference.ts` or `utils.ts`)

3. **Maintain Backward Compatibility**: 
   - Never modify existing `FederationEntityBuilder` methods
   - Add new type-safe methods alongside existing ones
   - Support mixed old/new patterns during migration

4. **Follow Test Organization**: 
   - Mirror source structure in `tests/` directory
   - Use `.test.ts` suffix for test files
   - Co-locate tests with source when appropriate

5. **Use Effect-TS Patterns**: 
   - All async operations use `Effect.Effect`
   - Error handling via `ErrorFactory` pattern
   - Exhaustive pattern matching with `Match.exhaustive`

6. **Type-Level Utilities**: 
   - Type inference utilities are type-level (compile-time), not runtime functions
   - Use conditional types and mapped types for inference
   - Export as type aliases, not functions

**Pattern Enforcement:**

**Code Review Checklist:**
- [ ] Follows namespace pattern for related functionality
- [ ] Uses consistent naming conventions (PascalCase for types, camelCase for functions)
- [ ] Maintains backward compatibility
- [ ] Tests mirror source structure
- [ ] Type utilities are type-level, not runtime functions
- [ ] Error handling uses Effect-TS patterns

**Linting Rules:**
- ESLint rules enforce naming conventions
- TypeScript strict mode ensures type safety
- Prettier enforces code formatting

**Documentation Requirements:**
- All public APIs must have JSDoc comments
- Type utilities must include usage examples
- Usage patterns must be documented

### Pattern Examples

**Good Examples:**

**Type Inference Namespace:**
```typescript
// ✅ Correct: Namespace pattern matching ASTConversion
export namespace TypeInference {
  export type InferType<TSchema extends Schema.Schema> = ...
  export type InferInput<TSchema extends Schema.Schema> = ...
  
  export const validateResolver = <TResolver, TSchema>(
    resolver: TResolver,
    schema: TSchema
  ): Effect.Effect<void, TypeInferenceError> => ...
}
```

**Type-Safe Builder Method:**
```typescript
// ✅ Correct: New method alongside existing, clear naming
class FederationEntityBuilder {
  // Existing method (unchanged)
  withReferenceResolver(resolver: EntityReferenceResolver): this { ... }
  
  // New type-safe method
  withTypeSafeReferenceResolver<TInferred>(
    resolver: (ref: InferReference<TSchema>, ctx: TContext) => Effect.Effect<TInferred>
  ): this { ... }
}
```

**Test Organization:**
```typescript
// ✅ Correct: Test mirrors source structure
// Source: src/runtime/schema/types/inference.ts
// Test: tests/unit/runtime/schema/types/inference.test.ts

import { describe, it, expect } from 'vitest'
import { TypeInference } from '@runtime/schema/types'

describe('TypeInference', () => {
  it('should infer types from Effect Schema', () => {
    // Test implementation
  })
})
```

**Anti-Patterns:**

**Incorrect Namespace Usage:**
```typescript
// ❌ Wrong: Function-based instead of type-level
export const inferType = <TSchema>(schema: TSchema) => {
  // Runtime function - types are compile-time only!
}

// ✅ Correct: Type-level utility
export type InferType<TSchema extends Schema.Schema> = ...
```

**Incorrect File Naming:**
```typescript
// ❌ Wrong: Inconsistent naming
// File: src/runtime/schema/type-inference.ts
// File: src/runtime/schema/utils.ts

// ✅ Correct: Consistent naming
// File: src/runtime/schema/types/inference.ts
// File: src/runtime/schema/types/utilities.ts
```

**Breaking Backward Compatibility:**
```typescript
// ❌ Wrong: Modifying existing method signature
class FederationEntityBuilder {
  withReferenceResolver<TInferred>(resolver: ...): this {
    // Changed signature - breaks existing code!
  }
}

// ✅ Correct: Adding new method alongside existing
class FederationEntityBuilder {
  withReferenceResolver(resolver: EntityReferenceResolver): this { ... } // Unchanged
  withTypeSafeReferenceResolver<TInferred>(resolver: ...): this { ... } // New
}
```

## Project Structure & Boundaries

### Complete Project Directory Structure

```
f2/
├── README.md                           # Project documentation
├── ARCHITECTURE.md                     # Architecture documentation
├── CHANGELOG.md                        # Version history
├── CONTRIBUTING.md                     # Contribution guidelines
├── package.json                        # Package configuration
├── tsconfig.json                       # TypeScript configuration
├── tsconfig.build.json                 # Build-specific TypeScript config
├── tsdown.config.ts                    # Build tool configuration
├── vitest.config.ts                    # Test runner configuration
├── eslint.config.js                    # ESLint configuration
├── typedoc.json                        # TypeDoc configuration
├── knip.config.ts                     # Dead code detection config
├── bun.lock                            # Bun lockfile
├── .gitignore                          # Git ignore rules
├── src/                                # Source code
│   ├── index.ts                        # Main entry point
│   ├── api/                            # User-facing API layer
│   │   ├── index.ts                    # API barrel exports
│   │   ├── simple/                     # Simplified facade API
│   │   │   ├── facade.ts
│   │   │   └── index.ts
│   │   └── advanced/                   # Ultra-strict patterns
│   │       ├── strict.ts
│   │       └── index.ts
│   ├── runtime/                        # Core runtime layer
│   │   ├── index.ts                    # Runtime barrel exports
│   │   ├── core/                       # Core functionality
│   │   │   ├── index.ts
│   │   │   ├── builders/               # Entity builders
│   │   │   │   └── entity-builder.ts   # FederationEntityBuilder (enhanced with type-safe methods)
│   │   │   ├── errors/                 # Error system
│   │   │   │   └── errors.ts           # ErrorFactory, error types
│   │   │   ├── types/                  # Type definitions
│   │   │   │   └── types.ts            # FederationEntity, FieldResolver, etc.
│   │   │   └── schema-first-patterns.ts
│   │   ├── effect/                     # Effect-TS services
│   │   │   ├── index.ts
│   │   │   └── services/               # Effect services
│   │   │       ├── index.ts
│   │   │       ├── config.ts
│   │   │       ├── layers.ts
│   │   │       └── logger.ts
│   │   └── schema/                     # Schema processing
│   │       ├── index.ts                # Schema barrel exports
│   │       ├── ast/                    # AST conversion (existing)
│   │       │   └── ast.ts              # Effect Schema → GraphQL types
│   │       └── types/                  # Type inference (NEW)
│   │           ├── index.ts            # Barrel exports
│   │           ├── inference.ts        # Core type inference algorithms
│   │           └── utilities.ts       # Public type utilities (InferType, InferInput, etc.)
│   ├── federation/                     # Apollo Federation layer
│   │   ├── index.ts                    # Federation barrel exports
│   │   ├── composition/                # Schema composition
│   │   │   ├── composer.ts
│   │   │   └── index.ts
│   │   ├── entities/                   # Entity management
│   │   │   ├── index.ts
│   │   │   └── mesh.ts
│   │   └── subgraphs/                  # Subgraph management
│   │       ├── index.ts
│   │       └── subgraph.ts
│   ├── infrastructure/                 # Production infrastructure
│   │   ├── index.ts
│   │   ├── performance/                # Performance optimizations
│   │   │   ├── index.ts
│   │   │   ├── performance.ts
│   │   │   └── modules/
│   │   │       ├── index.ts
│   │   │       ├── cache.ts
│   │   │       ├── dataloader.ts
│   │   │       └── metrics.ts
│   │   ├── resilience/                 # Resilience patterns
│   │   │   ├── index.ts
│   │   │   ├── error-boundaries.ts
│   │   │   └── modules/
│   │   │       ├── index.ts
│   │   │       └── circuit-breaker.ts
│   │   └── subscriptions/              # Real-time subscriptions
│   │       ├── index.ts
│   │       └── subscriptions.ts
│   └── tooling/                        # Development tools
│       ├── index.ts
│       ├── cli/                        # CLI interface
│       │   └── index.ts
│       ├── cloud/                      # Cloud deployment
│       │   ├── index.ts
│       │   ├── edge.ts
│       │   ├── kubernetes.ts
│       │   ├── multi-cloud.ts
│       │   └── kubernetes/
│       │       ├── index.ts
│       │       ├── presets.ts
│       │       └── types.ts
│       ├── devtools/                   # Development tools
│       │   ├── index.ts
│       │   ├── playground.ts
│       │   ├── profiler.ts
│       │   └── schema-tools.ts
│       └── testing/                    # Testing utilities
│           └── index.ts
├── tests/                              # Test suite
│   ├── setup.ts                        # Test setup
│   ├── tsconfig.json                   # Test TypeScript config
│   ├── unit/                           # Unit tests
│   │   ├── core/
│   │   │   ├── entity-builder.test.ts
│   │   │   ├── entity-builder-coverage.test.ts
│   │   │   ├── errors.test.ts
│   │   │   ├── errors-coverage.test.ts
│   │   │   ├── schema-first-patterns.test.ts
│   │   │   └── ultra-strict-entity-builder.test.ts
│   │   ├── federation/
│   │   └── schema/
│   │       └── types/                  # NEW: Type inference tests
│   │           ├── inference.test.ts
│   │           └── utilities.test.ts
│   ├── integration/                    # Integration tests
│   │   ├── federation/
│   │   │   └── composition.test.ts
│   │   ├── federation-composer.test.ts
│   │   ├── federation-e2e.test.ts
│   │   └── type-inference.test.ts     # NEW: Type inference integration tests
│   ├── property-based/                 # Property-based tests
│   │   ├── entity-validation.test.ts
│   │   └── type-inference.test.ts     # NEW: Property-based type inference tests
│   └── utils/                          # Test utilities
│       └── test-layers.ts
├── infrastructure/                     # Infrastructure as Code
│   └── pulumi/                         # Pulumi configuration
│       ├── index.ts
│       ├── package.json
│       ├── Pulumi.dev.yaml
│       ├── Pulumi.yaml
│       └── tsconfig.json
├── docs/                               # Generated TypeDoc documentation
├── dist/                               # Build output (ESM/CJS)
├── coverage/                           # Test coverage reports
└── _bmad-output/                       # BMAD workflow outputs
    ├── architecture.md                 # This document
    ├── prd.md                          # Product Requirements Document
    ├── index.md                        # Documentation index
    ├── project-overview.md             # Project overview
    ├── development-guide.md             # Development guide
    └── source-tree-analysis.md         # Source tree analysis
```

### Architectural Boundaries

**Module Boundaries:**

**Runtime Layer (`src/runtime/`):**
- **Core Module**: Entity builders, error system, type definitions
  - Boundary: Provides foundation for all federation functionality
  - Integration: Used by federation, infrastructure, and API layers
- **Schema Module**: AST conversion and type inference
  - `ast/`: Effect Schema → GraphQL types (existing)
  - `types/`: Effect Schema → TypeScript types (NEW)
  - Boundary: Schema processing is isolated from business logic
  - Integration: Used by entity builders and federation composition
- **Effect Module**: Effect-TS services and layers
  - Boundary: Dependency injection and service management
  - Integration: Provides services to all layers

**Federation Layer (`src/federation/`):**
- **Composition**: Schema composition logic
  - Boundary: Handles federated schema merging
  - Integration: Uses runtime/core and runtime/schema
- **Entities**: Entity resolution and management
  - Boundary: Entity-specific federation logic
  - Integration: Uses runtime/core builders (with type inference)
- **Subgraphs**: Subgraph registration and discovery
  - Boundary: Service discovery and health monitoring
  - Integration: Uses runtime/effect services

**API Layer (`src/api/`):**
- **Simple Facade**: Simplified API for quick setup
  - Boundary: Hides Effect-TS complexity
  - Integration: Uses runtime and federation layers
- **Advanced API**: Ultra-strict patterns with phantom types
  - Boundary: Advanced type safety features
  - Integration: Uses runtime/core with type inference

**Type Inference Module (`src/runtime/schema/types/`):**
- **Boundary**: Isolated type-level utilities, no runtime code
- **Integration Points**:
  - Used by `FederationEntityBuilder` for type-safe methods
  - Used by compile-time validation
  - Provides types for IDE autocomplete (via TypeScript LSP)

### Requirements to Structure Mapping

**Type Inference & Derivation (FR1-FR7):**
- **Location**: `src/runtime/schema/types/inference.ts`
- **Components**: 
  - Core inference algorithms: `TypeInference.inferType()`, `TypeInference.inferInput()`
  - AST pattern matching: Exhaustive pattern matching over Effect Schema AST nodes
- **Type Utilities**: `src/runtime/schema/types/utilities.ts`
  - `InferType<TSchema>`, `InferInput<TSchema>`, `InferResolverArgs<TSchema>`, `InferResolverReturn<TSchema>`

**Resolver Type Validation (FR8-FR15):**
- **Location**: `src/runtime/core/builders/entity-builder.ts`
- **Components**: 
  - Type-safe builder methods: `withTypeSafeReferenceResolver()`, `withTypeSafeFieldResolver()`
  - Compile-time validation: Type-level conditional types validate resolver signatures
- **Integration**: Uses `TypeInference` namespace for type inference

**Developer Experience & IDE Integration (FR16-FR22):**
- **Location**: Type inference types flow through TypeScript Language Server automatically
- **Components**: 
  - Type utilities provide autocomplete via TypeScript LSP
  - Error messages: Standard TypeScript compile errors (enhanced with JSDoc)
- **No Custom Integration**: Leverages TypeScript LSP (no plugins needed)

**Schema Evolution & Breaking Change Detection (FR23-FR27):**
- **Location**: `src/runtime/schema/types/inference.ts`
- **Components**: 
  - Type-level utilities detect schema changes
  - Compile-time errors flag breaking changes in resolvers
- **Integration**: TypeScript compiler validates resolver compatibility

**Framework Integration & Distribution (FR36-FR43):**
- **Location**: Existing project structure
- **Components**: 
  - Package exports: `package.json` exports configuration
  - Module formats: ESM/CJS dual build via tsdown
  - Tree-shaking: Modular exports enable optimal bundling

**Documentation & Examples (FR44-FR50):**
- **Location**: 
  - API docs: Generated TypeDoc in `docs/`
  - Examples: JSDoc examples in source files
  - Guides: `README.md`, `CONTRIBUTING.md`

**Type System Quality (FR51-FR55):**
- **Location**: `src/runtime/schema/types/`
- **Components**: 
  - Zero `any` types: Enforced via TypeScript strict mode
  - Type inference coverage: Property-based tests validate coverage
  - Federation directive support: Type inference handles Apollo Federation directives

**Backward Compatibility (FR56-FR60):**
- **Location**: `src/runtime/core/builders/entity-builder.ts`
- **Components**: 
  - Existing methods: Unchanged `withReferenceResolver()`, etc.
  - New methods: Added alongside existing (`withTypeSafeReferenceResolver()`, etc.)
  - Mixed patterns: Framework supports both old and new patterns

### Integration Points

**Internal Communication:**

**Type Inference → Entity Builder:**
- Type inference provides types for builder method signatures
- Pattern: `withTypeSafeReferenceResolver<TInferred extends InferType<TSchema>>()`
- Integration: Type-level, compile-time only

**Entity Builder → Federation Composition:**
- Entity builders create federation entities
- Integration: Runtime, uses Effect-TS patterns

**Schema Processing → Type Inference:**
- Both use Effect Schema AST as input
- AST conversion (`ast.ts`) and type inference (`types/inference.ts`) are parallel processes
- Integration: Shared AST structure, different output (GraphQL types vs TypeScript types)

**External Integrations:**

**TypeScript Language Server:**
- Type inference types flow through TypeScript compiler
- IDE features (autocomplete, errors) work automatically
- Integration: Standard TypeScript LSP, no custom integration needed

**Effect-TS Schema:**
- Input: Effect Schema AST
- Processing: Type inference algorithms
- Output: TypeScript types

**GraphQL:**
- Type inference ensures TypeScript types match GraphQL SDL semantics
- Validation: Integration tests verify alignment

**Data Flow:**

**Type Inference Flow:**
```
Effect Schema → Schema AST → Type Inference → TypeScript Types → Resolver Validation
```

**Entity Building Flow:**
```
Effect Schema → Type Inference → Type-Safe Builder Methods → Federation Entity
```

**Compile-Time Validation Flow:**
```
Schema Change → Type Inference Update → TypeScript Compiler → Compile Errors (if breaking)
```

### File Organization Patterns

**Configuration Files:**
- Root level: `package.json`, `tsconfig.json`, build configs
- Test config: `tests/tsconfig.json` (extends root config)
- Infrastructure: `infrastructure/pulumi/` (separate package)

**Source Organization:**
- Layered architecture: `runtime/` → `federation/` → `infrastructure/` → `api/`
- Barrel exports: Each module has `index.ts` for clean imports
- Module structure: Feature-based organization within layers

**Test Organization:**
- Mirrors source structure: `tests/unit/runtime/schema/types/` matches `src/runtime/schema/types/`
- Test file naming: `*.test.ts` suffix
- Test types: Unit, integration, property-based

**Asset Organization:**
- Build output: `dist/` (ESM and CJS formats)
- Documentation: `docs/` (generated TypeDoc)
- Coverage: `coverage/` (test coverage reports)

### Development Workflow Integration

**Development Server Structure:**
- Source code: `src/` (TypeScript source)
- Development: Bun watch mode (`bun run dev`)
- Type checking: `bun run typecheck` (TypeScript compiler)

**Build Process Structure:**
- Build tool: tsdown (configured in `tsdown.config.ts`)
- Output: `dist/` (ESM `.js` and CJS `.cjs` formats)
- Type definitions: `.d.ts` files included in distribution
- Tree-shaking: Enabled via modular exports

**Deployment Structure:**
- Package: npm package (`@cqrs/federation`)
- Distribution: `dist/` directory (included in package)
- Documentation: `docs/` (can be published separately)
- Infrastructure: `infrastructure/pulumi/` (separate deployment)

## Architecture Validation Results

### Coherence Validation ✅

**Decision Compatibility:**

All architectural decisions work together coherently:

- **Technology Stack**: TypeScript 5.9+, Effect-TS 3.17+, GraphQL 16.11+ are fully compatible
- **Type Inference Module**: Separate `src/runtime/schema/types/` module aligns with existing `ast/` module structure
- **Compile-Time Validation**: TypeScript type system integration leverages existing TypeScript compiler infrastructure
- **API Extension Pattern**: Parallel type-safe methods maintain backward compatibility with existing `FederationEntityBuilder` API
- **IDE Integration**: TypeScript Language Server integration requires no additional tooling, works with existing IDE setup
- **Performance Strategy**: Type inference caching complements existing AST conversion caching patterns

**Pattern Consistency:**

Implementation patterns consistently support architectural decisions:

- **Namespace Pattern**: `TypeInference` namespace matches existing `ASTConversion` namespace pattern
- **Naming Conventions**: Consistent PascalCase for types, camelCase for functions across all modules
- **Error Handling**: Effect-TS error patterns (`ErrorFactory`) used consistently
- **Module Structure**: Barrel exports (`index.ts`) pattern maintained throughout
- **Test Organization**: Test structure mirrors source structure consistently

**Structure Alignment:**

Project structure fully supports all architectural decisions:

- **Type Inference Module**: `src/runtime/schema/types/` properly integrated into existing schema processing layer
- **Entity Builder Enhancement**: Type-safe methods added to existing `src/runtime/core/builders/entity-builder.ts`
- **Test Structure**: New test directories (`tests/unit/schema/types/`) mirror source structure
- **Integration Points**: Clear boundaries between type inference, AST conversion, and entity building
- **Module Exports**: Barrel exports enable clean import paths for type utilities

### Requirements Coverage Validation ✅

**Functional Requirements Coverage:**

All functional requirements are architecturally supported:

**Type Inference & Derivation (FR1-FR7):**
- ✅ FR1: `TypeInference.inferType()` provides automatic TypeScript types
- ✅ FR2: Direct Schema AST → TypeScript types (no GraphQL SDL intermediate)
- ✅ FR3: Inferred types used in resolver signatures via type-safe builder methods
- ✅ FR4: Type inference handles common patterns (Struct, String, Number, Boolean, Date, optional)
- ✅ FR5: Integration tests validate derived types match GraphQL SDL semantics
- ✅ FR6: Explicit type helpers (`InferType`, `InferInput`) available for edge cases
- ✅ FR7: Type inference algorithms handle AST nuances (branded types, refinements, unions)

**Resolver Type Validation (FR8-FR15):**
- ✅ FR8-FR11: Compile-time validation via TypeScript conditional types
- ✅ FR12: Schema field markers (`@computed`, `@deferred`) supported
- ✅ FR13: Required field coverage validation via mapped types
- ✅ FR14: Resolver argument inference from GraphQL query/mutation definitions
- ✅ FR15: Resolver implementations validated against schema-derived types

**Developer Experience & IDE Integration (FR16-FR22):**
- ✅ FR16-FR17: IDE autocomplete via TypeScript Language Server (automatic)
- ✅ FR18: Self-documenting code through inferred types
- ✅ FR19: Go-to-definition navigation via TypeScript LSP
- ✅ FR20-FR22: Compile-time errors flag affected resolvers immediately

**Schema Evolution & Breaking Change Detection (FR23-FR27):**
- ✅ FR23-FR27: Type-level utilities detect breaking changes, TypeScript compiler flags errors

**Migration & Adoption (FR28-FR35):**
- ⚠️ FR28-FR35: Deferred - not needed for work-in-progress project (per user requirement)

**Framework Integration & Distribution (FR36-FR43):**
- ✅ FR36-FR43: Existing framework infrastructure supports all requirements

**Documentation & Examples (FR44-FR50):**
- ✅ FR44-FR50: Standard documentation practices (TypeDoc, JSDoc, examples)

**Type System Quality (FR51-FR55):**
- ✅ FR51: Zero `any` types enforced via TypeScript strict mode
- ✅ FR52: 95%+ inference coverage target via property-based testing
- ✅ FR53-FR55: Type inference handles standard patterns and federation directives

**Backward Compatibility (FR56-FR60):**
- ✅ FR56-FR60: API extension pattern maintains full backward compatibility

**Non-Functional Requirements Coverage:**

**Performance (NFR-P1, P2):**
- ✅ NFR-P1: Compile-time performance targets addressed via type inference caching
- ✅ NFR-P2: Type inference performance (<100ms per entity) via caching strategy

**Type Safety Quality (NFR-TS1-TS3):**
- ✅ NFR-TS1: Type inference accuracy via property-based testing
- ✅ NFR-TS2: Zero `any` types policy enforced via patterns
- ✅ NFR-TS3: 100% compile-time validation coverage via TypeScript type system

**Developer Experience (NFR-DX1-DX3):**
- ✅ NFR-DX1: Error message quality via TypeScript errors + JSDoc enhancement
- ✅ NFR-DX2: IDE integration quality via TypeScript Language Server
- ✅ NFR-DX3: Documentation completeness via TypeDoc and JSDoc requirements

**Integration & Compatibility (NFR-I1-I3):**
- ✅ NFR-I1-I3: TypeScript LSP compatibility, package manager support, runtime compatibility

**Reliability (NFR-R1-R3):**
- ✅ NFR-R1: Type inference correctness via property-based testing
- ✅ NFR-R2: Backward compatibility maintained via API extension pattern
- ⚠️ NFR-R3: Migration tool reliability not applicable (migration tooling deferred)

### Implementation Readiness Validation ✅

**Decision Completeness:**

All critical decisions are documented with versions and rationale:

- ✅ Type derivation architecture: Module structure, components, and versions specified
- ✅ Compile-time validation: Strategy, mechanisms, and implementation patterns documented
- ✅ API extension pattern: Design, rationale, and backward compatibility approach defined
- ✅ IDE integration: Approach and integration points clearly specified
- ✅ Performance optimization: Caching strategy and targets documented

**Structure Completeness:**

Project structure is complete and specific:

- ✅ Complete directory tree: All files and directories defined
- ✅ New modules: `src/runtime/schema/types/` structure fully specified
- ✅ Test structure: Test organization mirrors source structure
- ✅ Integration points: Component boundaries and communication patterns defined
- ✅ File organization: Configuration, source, test, and asset organization specified

**Pattern Completeness:**

Implementation patterns are comprehensive:

- ✅ Naming patterns: Namespace, type utilities, functions, files all specified
- ✅ Structure patterns: Module organization, test organization, import organization defined
- ✅ Format patterns: Type utility API design, error messages, output formats specified
- ✅ Communication patterns: Type inference API, builder pattern, error handling defined
- ✅ Process patterns: Type inference algorithm, validation process, error handling specified
- ✅ Enforcement guidelines: 6 mandatory patterns with code review checklist

### Gap Analysis Results

**Critical Gaps:** None identified

All critical architectural decisions are complete and documented. The architecture is ready for implementation.

**Important Gaps:**

1. **Type Inference Algorithm Details**: Core inference algorithms need detailed implementation specification
   - **Impact**: Medium - Implementation will require TypeScript type system expertise
   - **Mitigation**: Property-based tests will validate correctness
   - **Status**: Acceptable for MVP - can be refined during implementation

2. **Error Message Enhancement**: TypeScript error messages could be enhanced with custom error formatting
   - **Impact**: Low - Standard TypeScript errors are acceptable
   - **Mitigation**: JSDoc comments provide context
   - **Status**: Deferred to post-MVP enhancement

**Nice-to-Have Gaps:**

1. **Visual Documentation**: Schema-to-types visualization tools
2. **IDE Plugin**: Enhanced VS Code extension for GraphQL schema visualization
3. **Migration Tooling**: CLI tools for codebase analysis (deferred per user requirement)

### Validation Issues Addressed

**No Critical Issues Found**

The architecture is coherent, complete, and ready for implementation. All requirements are architecturally supported, and implementation patterns are comprehensive enough to guide consistent AI agent implementation.

**Minor Refinements Made:**

- Migration tooling removed from critical decisions (per user requirement)
- Implementation sequence updated to reflect no migration tooling phase
- Cross-component dependencies updated to remove migration tooling references

### Architecture Completeness Checklist

**✅ Requirements Analysis**

- [x] Project context thoroughly analyzed
- [x] Scale and complexity assessed (Medium complexity, TypeScript library enhancement)
- [x] Technical constraints identified (TypeScript 5.9+, Effect-TS 3.17+, performance targets)
- [x] Cross-cutting concerns mapped (Type system integration, AST transformation, compile-time validation, IDE integration, backward compatibility)

**✅ Architectural Decisions**

- [x] Critical decisions documented with versions
  - Type derivation architecture: `src/runtime/schema/types/` module
  - Compile-time validation: TypeScript type system integration
  - API extension pattern: Parallel type-safe methods
  - IDE integration: TypeScript Language Server
  - Performance optimization: Type inference caching
- [x] Technology stack fully specified (TypeScript 5.9+, Effect-TS 3.17+, GraphQL 16.11+)
- [x] Integration patterns defined (Type inference → Entity Builder → Federation)
- [x] Performance considerations addressed (Caching, <100ms per entity, <5s compile time)

**✅ Implementation Patterns**

- [x] Naming conventions established (Namespace pattern, PascalCase types, camelCase functions)
- [x] Structure patterns defined (Module organization, test mirroring, barrel exports)
- [x] Communication patterns specified (Type inference API, builder pattern, error handling)
- [x] Process patterns documented (Type inference algorithm, validation process, error handling)

**✅ Project Structure**

- [x] Complete directory structure defined (Full project tree with all files)
- [x] Component boundaries established (Runtime, Federation, Infrastructure, API layers)
- [x] Integration points mapped (Type inference → Entity Builder, Schema → Types, IDE integration)
- [x] Requirements to structure mapping complete (All FRs mapped to specific files/directories)

### Architecture Readiness Assessment

**Overall Status:** ✅ READY FOR IMPLEMENTATION

**Confidence Level:** HIGH

The architecture is comprehensive, coherent, and complete. All critical decisions are documented, implementation patterns are well-defined, and the project structure is fully specified. AI agents have clear guidance for consistent implementation.

**Key Strengths:**

1. **Clear Separation of Concerns**: Type inference module (`types/`) separate from AST conversion (`ast/`), enabling independent evolution
2. **Backward Compatibility**: API extension pattern maintains existing functionality while adding new capabilities
3. **Type Safety**: Comprehensive compile-time validation via TypeScript type system
4. **Developer Experience**: Automatic IDE integration via TypeScript Language Server (no custom plugins needed)
5. **Performance**: Caching strategy addresses compile-time performance requirements
6. **Comprehensive Patterns**: Detailed implementation patterns prevent AI agent conflicts
7. **Complete Structure**: Full project tree with all files and directories specified

**Areas for Future Enhancement:**

1. **Advanced GraphQL Features**: Enhanced type inference for unions and interfaces (post-MVP)
2. **IDE Plugin**: VS Code extension for enhanced GraphQL schema visualization (post-MVP)
3. **Visual Documentation**: Schema-to-types documentation generators (post-MVP)
4. **Incremental Type Checking**: Optimized type checking for large schemas (post-MVP)
5. **Migration Tooling**: CLI tools for codebase analysis (if needed in future)

### Implementation Handoff

**AI Agent Guidelines:**

When implementing the type inference enhancement, AI agents MUST:

1. **Follow Architectural Decisions Exactly**:
   - Use `TypeInference` namespace pattern (matching `ASTConversion`)
   - Implement type inference in `src/runtime/schema/types/inference.ts`
   - Add type utilities to `src/runtime/schema/types/utilities.ts`
   - Enhance entity builder with type-safe methods in `src/runtime/core/builders/entity-builder.ts`

2. **Use Implementation Patterns Consistently**:
   - Follow naming conventions (PascalCase types, camelCase functions)
   - Use namespace exports for related functionality
   - Maintain backward compatibility (add new methods alongside existing)
   - Use Effect-TS patterns for error handling

3. **Respect Project Structure and Boundaries**:
   - Place type inference code in `src/runtime/schema/types/`
   - Mirror test structure: `tests/unit/runtime/schema/types/`
   - Use barrel exports (`index.ts`) for clean imports
   - Maintain clear separation between AST conversion and type inference

4. **Refer to This Document**:
   - All architectural decisions are documented here
   - Implementation patterns provide specific guidance
   - Project structure shows exact file locations
   - Examples demonstrate correct patterns

**First Implementation Priority:**

1. **Create Type Inference Module Structure**:
   ```bash
   mkdir -p src/runtime/schema/types
   touch src/runtime/schema/types/inference.ts
   touch src/runtime/schema/types/utilities.ts
   touch src/runtime/schema/types/index.ts
   ```

2. **Implement Core Type Inference**:
   - Start with `TypeInference` namespace in `inference.ts`
   - Implement `InferType` and `InferInput` type utilities
   - Add property-based tests for type inference correctness

3. **Enhance Entity Builder**:
   - Add type-safe methods to `FederationEntityBuilder`
   - Implement compile-time validation using conditional types
   - Maintain backward compatibility with existing methods

4. **Add Tests**:
   - Unit tests: `tests/unit/runtime/schema/types/`
   - Property-based tests: `tests/property-based/type-inference.test.ts`
   - Integration tests: `tests/integration/type-inference.test.ts`

## Architecture Completion Summary

### Workflow Completion

**Architecture Decision Workflow:** COMPLETED ✅
**Total Steps Completed:** 8
**Date Completed:** 2025-12-19T07:31:50Z
**Document Location:** `_bmad-output/architecture.md`

### Final Architecture Deliverables

**📋 Complete Architecture Document**

- All architectural decisions documented with specific versions
- Implementation patterns ensuring AI agent consistency
- Complete project structure with all files and directories
- Requirements to architecture mapping
- Validation confirming coherence and completeness

**🏗️ Implementation Ready Foundation**

- **5** architectural decisions made (Type Derivation, Compile-Time Validation, API Extension, IDE Integration, Performance Optimization)
- **6** implementation pattern categories defined (Naming, Structure, Format, Communication, Process, Enforcement)
- **4** architectural components specified (Runtime, Federation, Infrastructure, API layers)
- **60** functional requirements fully supported
- **10+** non-functional requirements addressed

**📚 AI Agent Implementation Guide**

- Technology stack with verified versions (TypeScript 5.9+, Effect-TS 3.17+, GraphQL 16.11+)
- Consistency rules that prevent implementation conflicts
- Project structure with clear boundaries
- Integration patterns and communication standards

### Implementation Handoff

**For AI Agents:**
This architecture document is your complete guide for implementing the type inference enhancement for f2. Follow all decisions, patterns, and structures exactly as documented.

**First Implementation Priority:**

1. **Create Type Inference Module Structure**:
   ```bash
   mkdir -p src/runtime/schema/types
   touch src/runtime/schema/types/inference.ts
   touch src/runtime/schema/types/utilities.ts
   touch src/runtime/schema/types/index.ts
   ```

2. **Implement Core Type Inference**:
   - Start with `TypeInference` namespace in `inference.ts`
   - Implement `InferType` and `InferInput` type utilities
   - Add property-based tests for type inference correctness

3. **Enhance Entity Builder**:
   - Add type-safe methods to `FederationEntityBuilder`
   - Implement compile-time validation using conditional types
   - Maintain backward compatibility with existing methods

**Development Sequence:**

1. Create type inference module structure (`src/runtime/schema/types/`)
2. Implement core type inference algorithms (`inference.ts`)
3. Add public type utilities (`utilities.ts`)
4. Enhance entity builder with type-safe methods
5. Add comprehensive tests (unit, property-based, integration)
6. Update documentation with examples

### Quality Assurance Checklist

**✅ Architecture Coherence**

- [x] All decisions work together without conflicts
- [x] Technology choices are compatible (TypeScript 5.9+, Effect-TS 3.17+, GraphQL 16.11+)
- [x] Patterns support the architectural decisions (Namespace pattern, Effect-TS patterns)
- [x] Structure aligns with all choices (Layered architecture maintained)

**✅ Requirements Coverage**

- [x] All functional requirements are supported (60 FRs mapped to architecture)
- [x] All non-functional requirements are addressed (Performance, Type Safety, DX, Integration, Reliability)
- [x] Cross-cutting concerns are handled (Type system integration, AST transformation, IDE integration)
- [x] Integration points are defined (Type inference → Entity Builder → Federation)

**✅ Implementation Readiness**

- [x] Decisions are specific and actionable (Module structure, API patterns, validation strategy)
- [x] Patterns prevent agent conflicts (Comprehensive naming, structure, communication patterns)
- [x] Structure is complete and unambiguous (Full project tree with all files)
- [x] Examples are provided for clarity (Good examples and anti-patterns documented)

### Project Success Factors

**🎯 Clear Decision Framework**
Every technology choice was made collaboratively with clear rationale, ensuring all stakeholders understand the architectural direction. Type inference enhancement builds on existing foundation while maintaining backward compatibility.

**🔧 Consistency Guarantee**
Implementation patterns and rules ensure that multiple AI agents will produce compatible, consistent code that works together seamlessly. Namespace patterns, naming conventions, and structure patterns prevent conflicts.

**📋 Complete Coverage**
All project requirements are architecturally supported, with clear mapping from business needs (PRD) to technical implementation. 60 functional requirements and 10+ non-functional requirements fully addressed.

**🏗️ Solid Foundation**
The existing project infrastructure provides a production-ready foundation. Type inference enhancement integrates seamlessly without disrupting current architecture, following established Effect-TS patterns.

---

**Architecture Status:** READY FOR IMPLEMENTATION ✅

**Next Phase:** Begin implementation using the architectural decisions and patterns documented herein. Start with creating the type inference module structure and implementing core type inference algorithms.

**Document Maintenance:** Update this architecture when major technical decisions are made during implementation. The architecture serves as the single source of truth for all technical decisions.
