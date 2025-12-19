# @cqrs/federation - Development Guide

**Date:** 2025-12-19T07:29:28Z

## Prerequisites

### Required Software

- **Node.js**: >=20.0.0 (LTS recommended) or Bun >=1.0.0
- **TypeScript**: 5.9+ (installed as dev dependency)
- **Package Manager**: Bun (recommended) or npm/yarn/pnpm
- **Git**: Latest version for version control

### System Requirements

- **Operating System**: macOS, Linux, or Windows (WSL recommended)
- **Memory**: 4GB+ RAM recommended
- **Disk Space**: ~500MB for dependencies and build artifacts

## Environment Setup

### Initial Setup

```bash
# Clone the repository
git clone https://github.com/cqrs/federation.git
cd federation/packages/f2

# Install dependencies
bun install
# or
npm install

# Verify installation
bun run typecheck
bun test
```

### Environment Variables

No environment variables are required for local development. The framework uses Effect-TS configuration layers for environment-specific settings.

## Local Development

### Development Mode

```bash
# Start development mode with watch
bun run dev

# Build in watch mode
bun run build:watch
```

### Running Tests

```bash
# Run all tests
bun test

# Run specific test suites
bun test:unit              # Unit tests only
bun test:integration       # Integration tests only
bun test:coverage          # Generate coverage reports
bun test:watch             # Tests in watch mode
bun test:ui                # Vitest UI

# Run complete validation suite
bun run test:complete      # Comprehensive test suite
```

### Code Quality

```bash
# Type checking
bun run typecheck          # TypeScript type checking
bun run typecheck:tests    # Type check test files

# Linting
bun run lint               # Check for linting issues
bun run lint:fix           # Auto-fix linting issues

# Formatting
bun run format             # Format code with Prettier
bun run format:check       # Check formatting without changes

# Dead code detection
bun run knip               # Find unused code
bun run knip:fix           # Auto-fix unused code
```

## Build Process

### Production Build

```bash
# Clean build
bun run clean              # Remove dist directory
bun run build              # Production build with tsdown

# Build with TypeScript compiler
bun run build:tsc          # Alternative build method
```

### Build Output

The build process generates:
- **ESM modules**: `dist/*.js` - ES Module format
- **CommonJS modules**: `dist/*.cjs` - CommonJS format
- **Type definitions**: `dist/*.d.ts` - TypeScript declarations
- **Source maps**: `dist/*.js.map` - Source maps for debugging

### Build Configuration

Build configuration is managed in `tsdown.config.ts`:
- Multiple entry points for modular exports
- ESM and CJS dual format support
- Tree-shaking enabled
- External dependencies marked for bundlers

## Testing Approach

### Test Structure

```
tests/
├── unit/                  # Unit tests for individual modules
├── integration/           # Integration tests for federation scenarios
├── property-based/        # Property-based tests with fast-check
└── utils/                 # Test utilities and helpers
```

### Test Patterns

#### Unit Tests

```typescript
import { describe, it, expect } from 'vitest'
import { createEntityBuilder } from '@cqrs/federation'

describe('Entity Builder', () => {
  it('should create entity with valid schema', () => {
    const builder = createEntityBuilder('User', UserSchema, ['id'])
    expect(builder).toBeDefined()
  })
})
```

#### Integration Tests

```typescript
import { TestHarness } from '@cqrs/federation/tooling/testing'

describe('Federation Composition', () => {
  it('should compose multiple subgraphs', async () => {
    const harness = await TestHarness.create()
      .withEntity(userEntity)
      .withEntity(productEntity)
      .build()
    
    const result = await harness.compose()
    expect(result.success).toBe(true)
  })
})
```

### Test Coverage

Coverage thresholds (configured in `vitest.config.ts`):
- **Lines**: 75%
- **Functions**: 60%
- **Branches**: 70%
- **Statements**: 75%

## Common Development Tasks

### Adding a New Entity Builder Method

1. **Update Type Definitions** (`src/runtime/core/types/types.ts`)
2. **Implement Method** (`src/runtime/core/builders/entity-builder.ts`)
3. **Add Tests** (`tests/unit/core/entity-builder.test.ts`)
4. **Update Documentation** (JSDoc comments)
5. **Run Validation** (`bun run validate`)

### Adding a New Federation Feature

1. **Create Module** (`src/federation/[feature]/`)
2. **Export from Barrel** (`src/federation/index.ts`)
3. **Add Integration Tests** (`tests/integration/federation/`)
4. **Update Documentation** (README.md, TypeDoc)

### Updating Dependencies

```bash
# Check for outdated packages
bun outdated

# Update dependencies
bun update

# Audit security
bun run audit
bun run audit:fix
```

## Code Style and Standards

### TypeScript Guidelines

- **Strict Mode**: Always enabled, no exceptions
- **No `any` Types**: Use `unknown` with proper type guards
- **Effect-TS Patterns**: All async operations use `Effect.Effect`
- **Exhaustive Pattern Matching**: Use `Match.exhaustive` for error handling

### Code Formatting

- **Prettier**: Automatic formatting on save (configured in editor)
- **Line Length**: 100 characters (Prettier default)
- **Semicolons**: Required
- **Quotes**: Single quotes for strings

### Import Organization

```typescript
// 1. External dependencies
import { Effect } from 'effect'
import type { GraphQLSchema } from 'graphql'

// 2. Internal barrel exports
import { FederationEntityBuilder } from '@runtime/core'

// 3. Relative imports (avoid when possible)
import { helperFunction } from './helpers'
```

## Documentation

### Generating API Documentation

```bash
# Generate TypeDoc documentation
bun run docs:generate

# Documentation output: docs/
```

### Documentation Standards

- **JSDoc Comments**: Required for all public APIs
- **Examples**: Include working code examples
- **Type Annotations**: Document all parameters and return types
- **Error Documentation**: Document all possible errors

### Example JSDoc

```typescript
/**
 * Creates a federated entity builder with the specified configuration.
 *
 * @example
 * ```typescript
 * const builder = createEntityBuilder('User', UserSchema, ['id'])
 * ```
 *
 * @param typename - The GraphQL type name
 * @param schema - Effect Schema definition
 * @param keyFields - Array of key field names
 * @returns A new FederationEntityBuilder instance
 * @throws {ValidationError} When typename or keyFields are invalid
 * @since 2.0.0
 */
```

## Debugging

### TypeScript Debugging

```bash
# Type check with verbose output
bun run typecheck --verbose

# Check specific file
tsc --noEmit src/runtime/core/builders/entity-builder.ts
```

### Test Debugging

```bash
# Run tests with debug output
bun test --reporter=verbose

# Run specific test file
bun test tests/unit/core/entity-builder.test.ts

# Debug in VS Code: Set breakpoints and use "Debug Test" feature
```

### Effect-TS Debugging

The framework uses Effect-TS structured logging:

```typescript
import { FederationLogger } from '@runtime/effect'

const logger = yield* FederationLogger
yield* logger.debug('Debug message', { context: data })
```

## Performance Considerations

### Build Performance

- **tsdown**: Fast build tool optimized for TypeScript
- **Tree-shaking**: Enabled for optimal bundle sizes
- **Parallel Builds**: Multiple entry points build in parallel

### Test Performance

- **Vitest**: Fast test runner with ESM support
- **Test Isolation**: Each test runs in isolation
- **Parallel Execution**: Tests run in parallel (max 5 concurrent)

## Security

### Security Auditing

```bash
# Run security audit
bun run security              # Full security check
bun run audit                 # NPM audit
bun run audit:fix             # Auto-fix vulnerabilities
```

### Security Best Practices

- **Input Validation**: Always validate inputs using Effect Schema
- **Error Sanitization**: Don't leak sensitive data in error messages
- **Dependency Updates**: Keep dependencies updated
- **Security Reviews**: Security-sensitive changes require review

## Release Process

### Pre-Release Checklist

1. **Run Full Validation**
   ```bash
   bun run validate
   ```

2. **Update Version**
   - Update `package.json` version
   - Update `CHANGELOG.md`
   - Update `README.md` if needed

3. **Build and Test**
   ```bash
   bun run clean
   bun run build
   bun run test:complete
   ```

4. **Generate Documentation**
   ```bash
   bun run docs:generate
   ```

### Release Commands

```bash
# Prepare release (runs pre-publish checks)
bun run prepublishOnly

# Publish to npm (requires authentication)
npm publish
```

## Troubleshooting

### Common Issues

#### Type Errors

```bash
# Clear TypeScript cache
rm -rf node_modules/.cache
bun run typecheck
```

#### Test Failures

```bash
# Clear test cache
rm -rf node_modules/.vitest
bun test
```

#### Build Failures

```bash
# Clean and rebuild
bun run clean
rm -rf node_modules
bun install
bun run build
```

### Getting Help

- **Issues**: [GitHub Issues](https://github.com/cqrs/federation/issues)
- **Discussions**: [GitHub Discussions](https://github.com/cqrs/federation/discussions)
- **Documentation**: [TypeDoc](https://federation-docs.netlify.app/)

---

_Generated using BMAD Method `document-project` workflow_

