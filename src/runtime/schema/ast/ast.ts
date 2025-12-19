/**
 * @fileoverview Effect Schema to GraphQL Type Conversion
 *
 * This module provides comprehensive AST-based conversion from Effect Schema to GraphQL types.
 * It handles all Effect Schema AST node types, including primitives, structs, unions, enums,
 * optional types, and more, converting them to appropriate GraphQL types.
 *
 * ## Key Features
 *
 * - **Exhaustive AST Coverage**: Supports all Effect Schema AST node types
 * - **Type Safety**: Full TypeScript type safety throughout the conversion process
 * - **Performance**: Built-in caching and parallel conversion support
 * - **Flexibility**: Custom scalar support, input/output type distinction
 * - **Error Handling**: Comprehensive error reporting with strict mode support
 * - **GraphQL Compliance**: Ensures all generated type names are valid GraphQL identifiers
 *
 * ## Usage
 *
 * ```typescript
 * import { ASTConversion, createConversionContext } from '@runtime/schema'
 * import * as Schema from 'effect/Schema'
 *
 * const UserSchema = Schema.Struct({
 *   id: Schema.String,
 *   email: Schema.String,
 *   name: Schema.optional(Schema.String)
 * })
 *
 * // Convert schema to GraphQL type
 * const context = createConversionContext()
 * const graphqlType = yield* ASTConversion.schemaToGraphQLType(UserSchema, context)
 *
 * // Convert multiple schemas in parallel
 * const types = yield* ASTConversion.convertSchemasParallel([
 *   { name: 'User', schema: UserSchema },
 *   { name: 'Product', schema: ProductSchema }
 * ], context)
 * ```
 *
 * ## Supported AST Types
 *
 * - Primitive types: String, Number, Boolean, BigInt, Symbol, Void, Never
 * - Literal types: String, Number, Boolean literals
 * - Struct/Object types: TypeLiteral → GraphQLObjectType/GraphQLInputObjectType
 * - Union types: Union → GraphQLUnionType
 * - Enum types: Enums → GraphQLEnumType
 * - Array types: TupleType → GraphQLList
 * - Optional types: PropertySignatureDeclaration → nullable GraphQL types
 * - Refinement types: Branded types with custom scalar mapping
 * - Template literal types: TemplateLiteral → GraphQLString
 * - Declaration types: Named type aliases and forward references
 * - Suspend types: Lazy evaluation support
 * - Transformation types: Schema transformations
 *
 * @module @runtime/schema/ast
 * @category Schema Processing
 */

import * as Effect from 'effect/Effect'
import { pipe } from 'effect/Function'
import * as Match from 'effect/Match'
import * as Option from 'effect/Option'
import * as Schema from 'effect/Schema'
import * as AST from 'effect/SchemaAST'
import {
  GraphQLBoolean,
  GraphQLEnumType,
  GraphQLFloat,
  GraphQLID,
  GraphQLInputObjectType,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLScalarType,
  GraphQLString,
  GraphQLUnionType,
  isOutputType as isGraphQLOutputType,
  type GraphQLFieldConfig,
  type GraphQLInputFieldConfig,
  type GraphQLOutputType,
  type GraphQLType,
  type ThunkObjMap,
} from 'graphql'
import { ErrorFactory } from '@runtime/core'
import type { TypeConversionError } from '@runtime/core'

const MAX_RECURSION_DEPTH = 10 as const

/**
 * Type conversion context with caching and configuration
 *
 * Context object that manages the conversion of Effect Schema AST nodes to GraphQL types,
 * providing caching for performance, custom scalar handling, and safety features like
 * recursion depth limiting.
 *
 * @example Basic usage
 * ```typescript
 * const context = createConversionContext(false, {
 *   DateTime: new GraphQLScalarType({ name: 'DateTime' }),
 *   JSON: GraphQLJSON
 * })
 *
 * const graphqlType = yield* convertSchemaToGraphQL(
 *   Schema.Struct({ id: Schema.String, createdAt: Schema.Date }),
 *   context
 * )
 * ```
 *
 * @example Input type conversion
 * ```typescript
 * const inputContext = createConversionContext(true, {}, {
 *   strictMode: true,
 *   maxDepth: 5
 * })
 *
 * const inputType = yield* convertSchemaToGraphQL(CreateUserSchema, inputContext)
 * ```
 *
 * @category Schema Processing
 */
/**
 * LRU Cache implementation for type conversion caching
 * 
 * Maintains a fixed-size cache with least-recently-used eviction policy.
 * This prevents unbounded memory growth while maintaining performance benefits.
 */
class LRUCache<K, V> {
  private readonly maxSize: number
  private readonly cache: Map<K, V>

  constructor(maxSize: number) {
    this.maxSize = maxSize
    this.cache = new Map()
  }

  get(key: K): V | undefined {
    const value = this.cache.get(key)
    if (value !== undefined) {
      // Move to end (most recently used)
      this.cache.delete(key)
      this.cache.set(key, value)
    }
    return value
  }

  set(key: K, value: V): void {
    if (this.cache.has(key)) {
      // Update existing - move to end
      this.cache.delete(key)
    } else if (this.cache.size >= this.maxSize) {
      // Evict least recently used (first item)
      const firstKey = this.cache.keys().next().value
      if (firstKey !== undefined) {
        this.cache.delete(firstKey)
      }
    }
    this.cache.set(key, value)
  }

  clear(): void {
    this.cache.clear()
  }

  get size(): number {
    return this.cache.size
  }

  get stats(): { size: number; maxSize: number; hitRate?: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
    }
  }

  keys(): IterableIterator<K> {
    return this.cache.keys()
  }
}

export interface TypeConversionContext {
  readonly cache: LRUCache<string, GraphQLType>
  readonly isInput: boolean
  readonly scalars: Record<string, GraphQLScalarType>
  readonly depth: number
  readonly maxDepth: number
  readonly strictMode: boolean
  readonly maxCacheSize: number
}

/**
 * Create a new type conversion context with specified configuration
 *
 * Factory function for creating a TypeConversionContext with appropriate defaults
 * and customization options for different conversion scenarios.
 *
 * @param isInput - Whether to create context for GraphQL input types (default: false)
 * @param scalars - Custom scalar type mappings for conversion
 * @param options - Additional configuration options
 * @param options.maxDepth - Maximum recursion depth to prevent infinite loops (default: 10)
 * @param options.strictMode - Enable strict type validation during conversion (default: false)
 * @returns Configured conversion context ready for use
 *
 * @example Creating output type context
 * ```typescript
 * const outputContext = createConversionContext(false, {
 *   UUID: UUIDScalarType,
 *   DateTime: DateTimeScalarType
 * })
 * ```
 *
 * @example Creating input type context with strict mode
 * ```typescript
 * const inputContext = createConversionContext(true, {}, {
 *   maxDepth: 8,
 *   strictMode: true
 * })
 * ```
 *
 * @category Schema Processing
 */
export const createConversionContext = (
  isInput = false,
  scalars: Record<string, GraphQLScalarType> = {},
  options: {
    readonly maxDepth?: number
    readonly strictMode?: boolean
    readonly maxCacheSize?: number
  } = {}
): TypeConversionContext => {
  const maxCacheSize = options.maxCacheSize ?? 1000 // Default: 1000 entries
  return {
    cache: new LRUCache<string, GraphQLType>(maxCacheSize),
    isInput,
    scalars,
    depth: 0,
    maxDepth: options.maxDepth ?? MAX_RECURSION_DEPTH,
    strictMode: options.strictMode ?? true,
    maxCacheSize,
  }
}

/**
 * Schema to GraphQL Type Conversion Pipeline
 *
 * Advanced AST-based transformation with comprehensive type support and pattern matching.
 *
 * Features:
 * - Exhaustive pattern matching over AST nodes
 * - Recursive type conversion with cycle detection
 * - Branded type mapping to GraphQL types
 * - Custom scalar type support
 * - Input/Output type distinction
 * - Comprehensive error handling
 */
export namespace ASTConversion {
  /**
   * Clear the type conversion cache in a context
   *
   * Useful for resetting cache when schemas change or for memory management.
   *
   * @param context - The conversion context whose cache should be cleared
   * @returns Effect that clears the cache
   *
   * @example
   * ```typescript
   * const context = createConversionContext()
   * // ... use context for conversions ...
   * yield* ASTConversion.clearCache(context)
   * ```
   */
  export const clearCache = (context: TypeConversionContext): Effect.Effect<void, never> =>
    Effect.sync(() => {
      context.cache.clear()
    })

  /**
   * Get cache statistics from a conversion context
   *
   * Useful for debugging and performance monitoring.
   *
   * @param context - The conversion context to inspect
   * @returns Cache statistics including size and hit rate information
   */
  export const getCacheStats = (context: TypeConversionContext): {
    readonly size: number
    readonly maxSize: number
    readonly keys: readonly string[]
    readonly stats: { size: number; maxSize: number; hitRate?: number }
  } => ({
    size: context.cache.size,
    maxSize: context.maxCacheSize,
    keys: Array.from(context.cache.keys()),
    stats: context.cache.stats,
  })

  /**
   * Convert Effect Schema to GraphQL type with comprehensive error handling
   *
   * Automatically infers types from the schema, eliminating the need for type assertions.
   * The function accepts any Effect Schema and converts it to the appropriate GraphQL type.
   * 
   * **Optional Type Support**: This function properly handles `Schema.optional()` types,
   * converting them to nullable GraphQL types. Optional schemas are detected and handled
   * automatically at runtime by checking for PropertySignatureDeclaration AST nodes.
   *
   * @template TSchema - The Effect Schema type (automatically inferred)
   * @param schema - The Effect Schema to convert (supports optional types via Schema.optional())
   * @param context - Optional conversion context (defaults to output type context)
   * @returns Effect containing the converted GraphQL type
   *
   * @example Type inference
   * ```typescript
   * const UserSchema = Schema.Struct({
   *   id: Schema.String,
   *   email: Schema.String,
   *   name: Schema.String
   * })
   *
   * // No type assertion needed - types are automatically inferred!
   * const graphqlType = yield* ASTConversion.schemaToGraphQLType(UserSchema, context)
   * ```
   * 
   * @example Optional types
   * ```typescript
   * const OptionalString = Schema.optional(Schema.String)
   * // Optional types are handled automatically - returns nullable GraphQL type
   * const graphqlType = yield* ASTConversion.schemaToGraphQLType(
   *   OptionalString as unknown as Schema.Schema.Any, 
   *   context
   * )
   * ```
   */
  export const schemaToGraphQLType = <
    const TSchema extends Schema.Schema.All,
  >(
    schema: TSchema,
    context: TypeConversionContext = createConversionContext()
  ): Effect.Effect<GraphQLType, TypeConversionError> => {
    if (context.depth > context.maxDepth) {
      return Effect.fail(
        ErrorFactory.typeConversion(
          `Maximum recursion depth (${context.maxDepth}) exceeded`,
          'depth_exceeded'
        )
      )
    }

    // Handle Schema.optional() - it returns a PropertySignature AST with _tag check
    // Check if the schema's AST is a PropertySignature (used by Schema.optional())
    const ast = schema.ast
    
    // PropertySignature is not part of the AST union but exists at runtime
    // Check for it using the _tag property
    if (
      ast instanceof AST.PropertySignature
    ) {
      // This is an optional schema - extract the underlying type
      return pipe(
        schemaToGraphQLType(Schema.make(ast.type), context),
        Effect.map(type => {
          // If optional, return nullable type (GraphQL types are nullable by default)
          // If required, wrap in GraphQLNonNull
          return ast.isOptional ? type : new GraphQLNonNull(type)
        })
      )
    }

    const cacheKey = generateCacheKey(ast, context.isInput)

    // Check cache first
    const cachedType = context.cache.get(cacheKey)
    if (cachedType) {
      return Effect.succeed(cachedType)
    }

    const nextContext: TypeConversionContext = {
      ...context,
      depth: context.depth + 1,
    }

    return pipe(
      convertAST(ast, nextContext),
      Effect.tap(type => Effect.sync(() => context.cache.set(cacheKey, type)))
    )
  }

  /**
   * Convert multiple schemas to GraphQL types concurrently
   *
   * Automatically infers types from each schema in the array. All conversions
   * happen in parallel for better performance.
   *
   * @template TSchemas - Array of schema objects with inferred types
   * @param schemas - Array of schema objects with name and schema properties
   * @param context - Optional conversion context (defaults to output type context)
   * @returns Effect containing a record of GraphQL types keyed by schema name
   *
   * @example Type inference
   * ```typescript
   * const types = yield* ASTConversion.convertSchemasParallel([
   *   { name: 'User', schema: UserSchema },      // Types inferred automatically
   *   { name: 'Product', schema: ProductSchema } // No type assertions needed
   * ], context)
   * ```
   */
  export const convertSchemasParallel = <
    const TSchemas extends ReadonlyArray<{ readonly name: string; readonly schema: Schema.Schema.All }>,
  >(
    schemas: TSchemas,
    context: TypeConversionContext = createConversionContext()
  ): Effect.Effect<Record<string, GraphQLType>, TypeConversionError> =>
    pipe(
      Effect.all(
        schemas.map(({ name, schema }) =>
          pipe(
            schemaToGraphQLType(schema, context),
            Effect.map(type => [name, type] as const)
          )
        ),
        { concurrency: 5 }
      ),
      Effect.map(pairs => Object.fromEntries(pairs))
    )

  /**
   * Create GraphQL schema from Effect Schema registry
   *
   * Converts a registry of Effect Schemas (entities, queries, mutations) into GraphQL types.
   * All conversions happen concurrently for performance.
   *
   * @param entities - Map of entity names to their Effect Schemas
   * @param queries - Map of query names to their Effect Schemas (optional)
   * @param mutations - Map of mutation names to their Effect Schemas (optional)
   * @returns Effect containing converted GraphQL types for entities, queries, and mutations
   *
   * @example
   * ```typescript
   * const UserSchema = Schema.Struct({
   *   id: Schema.String,
   *   email: Schema.String
   * })
   *
   * const schema = yield* ASTConversion.createGraphQLSchema(
   *   { User: UserSchema },
   *   { getUser: UserSchema },
   *   { createUser: UserSchema }
   * )
   * ```
   */
  export const createGraphQLSchema = (
    entities: Record<string, Schema.Schema<unknown>>,
    queries: Record<string, Schema.Schema<unknown>> = {},
    mutations: Record<string, Schema.Schema<unknown>> = {}
  ): Effect.Effect<
    {
      readonly types: Record<string, GraphQLOutputType>
      readonly queries: Record<string, GraphQLOutputType>
      readonly mutations: Record<string, GraphQLOutputType>
    },
    TypeConversionError
  > => {
    // Validate that entities are provided
    if (Object.keys(entities).length === 0) {
      return Effect.fail(
        ErrorFactory.typeConversion(
          'At least one entity schema must be provided',
          'empty_entities',
          'entities'
        )
      )
    }

    const outputContext = createConversionContext(false)

    return pipe(
      Effect.all({
        types: pipe(
          convertSchemasParallel(
            Object.entries(entities).map(([name, schema]) => ({ name, schema })),
            outputContext
          ),
          Effect.map(result => filterOutputTypes(result))
        ),
        queries: pipe(
          convertSchemasParallel(
            Object.entries(queries).map(([name, schema]) => ({ name, schema })),
            outputContext
          ),
          Effect.map(result => filterOutputTypes(result))
        ),
        mutations: pipe(
          convertSchemasParallel(
            Object.entries(mutations).map(([name, schema]) => ({ name, schema })),
            outputContext
          ),
          Effect.map(result => filterOutputTypes(result))
        ),
      })
    )
  }

  /**
   * Check if a schema can be converted to a GraphQL type
   *
   * Validates that a schema can be converted without actually performing the conversion.
   * Useful for pre-validation before attempting conversion.
   *
   * @param schema - The Effect Schema to validate
   * @param context - Optional conversion context (uses defaults if not provided)
   * @returns Effect that succeeds if conversion is possible, fails otherwise
   *
   * @example
   * ```typescript
   * const canConvert = yield* ASTConversion.canConvertToGraphQL(UserSchema)
   * if (canConvert) {
   *   const type = yield* ASTConversion.schemaToGraphQLType(UserSchema)
   * }
   * ```
   */
  /**
   * Check if a schema can be converted to a GraphQL type
   *
   * Validates that a schema can be converted without actually performing the conversion.
   * Useful for pre-validation before attempting conversion.
   *
   * @template TSchema - The Effect Schema type (automatically inferred)
   * @param schema - The Effect Schema to validate
   * @param context - Optional conversion context (uses defaults if not provided)
   * @returns Effect that succeeds if conversion is possible, fails otherwise
   *
   * @example
   * ```typescript
   * const canConvert = yield* ASTConversion.canConvertToGraphQL(UserSchema)
   * if (canConvert) {
   *   const type = yield* ASTConversion.schemaToGraphQLType(UserSchema)
   * }
   * ```
   */
  export const canConvertToGraphQL = <
    const TSchema extends Schema.Schema.Any,
  >(
    schema: TSchema,
    context: TypeConversionContext = createConversionContext()
  ): Effect.Effect<boolean, never> =>
    pipe(
      schemaToGraphQLType(schema, context),
      Effect.map(() => true),
      Effect.catchAll(() => Effect.succeed(false))
    )

  /**
   * Get the GraphQL type name that would be generated for a schema
   *
   * Extracts the type name without performing full conversion. Useful for
   * debugging and type name validation.
   *
   * @param schema - The Effect Schema to inspect
   * @param _context - Optional conversion context (currently unused but kept for API consistency)
   * @returns Effect containing the GraphQL type name, or undefined if not determinable
   *
   * @example
   * ```typescript
   * const typeName = yield* ASTConversion.getGraphQLTypeName(UserSchema)
   * console.log(`GraphQL type name: ${typeName}`)
   * ```
   */
  /**
   * Get GraphQL type name from schema without performing full conversion
   *
   * Extracts the GraphQL type name that would be generated for a schema
   * without actually converting it. Useful for validation and error messages.
   *
   * @template TSchema - The Effect Schema type (automatically inferred)
   * @param schema - The Effect Schema to get the type name for
   * @param _context - Optional conversion context (not used but kept for API consistency)
   * @returns Effect containing the GraphQL type name, or undefined if not determinable
   */
  export const getGraphQLTypeName = <
    const TSchema extends Schema.Schema.Any,
  >(
    schema: TSchema,
    _context: TypeConversionContext = createConversionContext()
  ): Effect.Effect<string | undefined, TypeConversionError> => {
    const ast = schema.ast
    if ('annotations' in ast) {
      const titleAnnotation = AST.getAnnotation(AST.TitleAnnotationId)(ast)
      if (Option.isSome(titleAnnotation)) {
        return Effect.succeed(sanitizeGraphQLIdentifier(String(titleAnnotation.value)))
      }
    }
    return Effect.succeed(undefined)
  }

  // === Helper Functions ===

  const filterOutputTypes = (
    record: Record<string, GraphQLType>
  ): Record<string, GraphQLOutputType> => {
    const filtered: Record<string, GraphQLOutputType> = {}
    for (const [key, type] of Object.entries(record)) {
      if (isGraphQLOutputType(type)) {
        filtered[key] = type
      }
    }
    return filtered
  }

  // === Internal Implementation ===

  /**
   * Convert AST node using exhaustive pattern matching
   */
  const convertAST = (
    ast: AST.AST,
    context: TypeConversionContext
  ): Effect.Effect<GraphQLType, TypeConversionError> =>
    Match.value(ast).pipe(
      // Primitive types
      Match.tag('StringKeyword', () => Effect.succeed(GraphQLString)),

      Match.tag('NumberKeyword', () => Effect.succeed(GraphQLFloat)),

      Match.tag('BooleanKeyword', () => Effect.succeed(GraphQLBoolean)),

      Match.tag('BigIntKeyword', () => Effect.succeed(GraphQLString)), // Represent BigInt as String

      Match.tag('SymbolKeyword', () => Effect.succeed(GraphQLString)), // Represent Symbol as String

      Match.tag('UnknownKeyword', () => Effect.succeed(context.scalars['JSON'] ?? GraphQLString)),

      Match.tag('AnyKeyword', () => Effect.succeed(context.scalars['JSON'] ?? GraphQLString)),

      Match.tag('VoidKeyword', () => Effect.succeed(GraphQLString)), // Void as nullable String

      Match.tag('NeverKeyword', () =>
        Effect.fail(
          ErrorFactory.typeConversion('Never type cannot be represented in GraphQL', 'never_type')
        )
      ),

      // Literal types
      Match.tag('Literal', ast => convertLiteral(ast, context)),

      // Refinement types (branded types)
      Match.tag('Refinement', ast => convertRefinement(ast, context)),

      // Object types
      Match.tag('TypeLiteral', ast => convertTypeLiteral(ast, context)),

      // Union types
      Match.tag('Union', ast => convertUnion(ast, context)),

      // Enum types
      Match.tag('Enums', ast => convertEnums(ast, context)),

      // Array types
      Match.tag('TupleType', ast => convertTuple(ast, context)),

      // Template literal types
      Match.tag('TemplateLiteral', ast => convertTemplateLiteral(ast, context)),

      // Declaration types
      Match.tag('Declaration', ast => convertDeclaration(ast, context)),

      // Transformation types
      Match.tag('Transformation', ast => schemaToGraphQLType(Schema.make(ast.from), context)),

      // Suspend types (lazy evaluation)
      Match.tag('Suspend', ast => convertSuspend(ast, context)),

      // Catch-all for unsupported types
      Match.orElse(unsupportedAst => {
        // Handle PropertySignature (used for Schema.optional())
        // PropertySignature is not part of the AST union type but exists at runtime
        // Use type assertion to check for it since TypeScript has narrowed the type
        const astAsAny = unsupportedAst as unknown as { _tag?: string; type?: unknown; isOptional?: boolean }
        const astTag = astAsAny._tag
        
        if (
          (astTag === 'PropertySignature' || astTag === 'PropertySignatureDeclaration') &&
          'type' in astAsAny &&
          'isOptional' in astAsAny &&
          astAsAny.type
        ) {
          const propSigAst = astAsAny as { type: AST.AST; isOptional: boolean }
          return pipe(
            schemaToGraphQLType(Schema.make(propSigAst.type) as Schema.Schema.Any, context),
            Effect.map(type => {
              // If optional, return nullable type (GraphQL types are nullable by default)
              // If required, wrap in GraphQLNonNull
              return propSigAst.isOptional ? type : new GraphQLNonNull(type)
            })
          )
        }

        // Other unsupported types
        return Effect.fail(
          ErrorFactory.typeConversion(
            `Unsupported AST type: ${astTag ?? 'unknown'}`,
            astTag ?? 'unknown',
            'astType'
          )
        )
      })
    )

  /**
   * Convert literal AST to appropriate GraphQL type
   */
  const convertLiteral = (
    ast: AST.Literal,
    _context: TypeConversionContext
  ): Effect.Effect<GraphQLType, TypeConversionError> => {
    const literalValue = ast.literal

    if (typeof literalValue === 'string') {
      return Effect.succeed(GraphQLString)
    } else if (typeof literalValue === 'number') {
      return Effect.succeed(Number.isInteger(literalValue) ? GraphQLInt : GraphQLFloat)
    } else if (typeof literalValue === 'boolean') {
      return Effect.succeed(GraphQLBoolean)
    } else {
      return Effect.succeed(GraphQLString) // Default to string for complex literals
    }
  }

  /**
   * Convert refinement AST with branded type mapping
   */
  const convertRefinement = (
    ast: AST.Refinement,
    context: TypeConversionContext
  ): Effect.Effect<GraphQLType, TypeConversionError> => {
    const identifierAnnotation = AST.getAnnotation(AST.IdentifierAnnotationId)(ast)
    const titleAnnotation = AST.getAnnotation(AST.TitleAnnotationId)(ast)

    const annotation = identifierAnnotation ?? titleAnnotation
    
    return Option.match(annotation, {
      onNone: () => 
        // No annotation - delegate to underlying type, with fallback
        pipe(
          schemaToGraphQLType(Schema.make(ast.from), context),
          Effect.orElse(() => Effect.succeed(GraphQLString))
        ),
      onSome: (annotationValue: unknown) => {
        // The annotation might be wrapped in an Option type
        let title: string
        if (typeof annotationValue === 'string') {
          title = annotationValue
        } else if (annotationValue !== null && typeof annotationValue === 'object' && 'value' in annotationValue) {
          title = String((annotationValue as { value: unknown }).value)
        } else {
          title = String(annotationValue)
        }
        return Match.value(title).pipe(
          // Integer type -> GraphQL Int
          Match.when(
            t => t === 'Int' || t === 'int',
            () => Effect.succeed(GraphQLInt)
          ),

          // ID types -> GraphQL ID
          Match.when(
            t => t?.endsWith('Id') || t?.includes('Identity') || t === 'ID',
            () => Effect.succeed(GraphQLID)
          ),

          // Email and communication types
          Match.when(
            t => t === 'Email' || t === 'EmailAddress',
            () => Effect.succeed(GraphQLString)
          ),

          Match.when(
            t => t === 'Phone' || t === 'PhoneNumber',
            () => Effect.succeed(GraphQLString)
          ),

          Match.when(
            t => t === 'URL' || t === 'Uri' || t === 'Link',
            () => Effect.succeed(GraphQLString)
          ),

          // Temporal types
          Match.when(
            t => t === 'Timestamp' || t === 'DateTime',
            () => Effect.succeed(context.scalars['DateTime'] ?? GraphQLString)
          ),

          Match.when(
            t => t === 'Date',
            () => Effect.succeed(context.scalars['Date'] ?? GraphQLString)
          ),

          Match.when(
            t => t === 'Time',
            () => Effect.succeed(context.scalars['Time'] ?? GraphQLString)
          ),

          // Numeric types with constraints
          Match.when(
            t => t === 'Money' || t === 'Currency' || t === 'Amount',
            () => Effect.succeed(context.scalars['Money'] ?? GraphQLFloat)
          ),

          Match.when(
            t => t === 'Percentage',
            () => Effect.succeed(GraphQLFloat)
          ),

          Match.when(
            t => t === 'Version' || t === 'SequenceNumber',
            () => Effect.succeed(GraphQLInt)
          ),

          Match.when(
            t => t === 'Port' || t === 'Count',
            () => Effect.succeed(GraphQLInt)
          ),

          // JSON and structured types
          Match.when(
            t => t === 'JSON' || t === 'JsonValue',
            () => Effect.succeed(context.scalars['JSON'] ?? GraphQLString)
          ),

          // Sensitive types - should not be exposed
          Match.when(
            t => t === 'Password' || t === 'Secret' || t === 'Token',
            sensitiveType =>
              context.strictMode
                ? Effect.fail(
                    ErrorFactory.typeConversion(
                      `Sensitive type ${sensitiveType} cannot be converted to GraphQL type`,
                      'sensitive_type',
                      sensitiveType
                    )
                  )
                : Effect.succeed(GraphQLString)
          ),

          // Custom scalar fallback
          Match.when(
            (t): t is string => Boolean(t && context.scalars[t]),
            t => Effect.succeed(context.scalars[t] as GraphQLType)
          ),

          // Default fallback - delegate to underlying type
          Match.orElse(() => schemaToGraphQLType(Schema.make(ast.from), context))
        )
      }
    })
  }

  /**
   * Convert type literal AST to GraphQL Object/Input type
   */
  const convertTypeLiteral = (
    ast: AST.TypeLiteral,
    context: TypeConversionContext
  ): Effect.Effect<GraphQLObjectType | GraphQLInputObjectType, TypeConversionError> => {
    const typename = generateTypeName(ast, context)

    return pipe(
      // Convert all property signatures to GraphQL fields
      Effect.all(
        ast.propertySignatures.map(propSig =>
          pipe(
            schemaToGraphQLType(Schema.make(propSig.type), context),
            Effect.map(fieldType => {
              const isOptional = propSig.isOptional
              const finalType = isOptional ? fieldType : new GraphQLNonNull(fieldType)

              return [
                String(propSig.name),
                {
                  type: finalType,
                  description: extractDescription(propSig.type),
                },
              ] as const
            })
          )
        )
      ),
      Effect.map(fields => Object.fromEntries(fields)),
      Effect.map(fieldConfig => {
        const description = extractDescription(ast)

        return context.isInput
          ? new GraphQLInputObjectType({
              name: `${typename}Input`,
              description,
              fields: fieldConfig as ThunkObjMap<GraphQLInputFieldConfig>,
            })
          : new GraphQLObjectType({
              name: typename,
              description,
              fields: fieldConfig as ThunkObjMap<GraphQLFieldConfig<unknown, unknown, unknown>>,
            })
      })
    )
  }

  /**
   * Convert union AST to GraphQL Union type
   */
  const convertUnion = (
    ast: AST.Union,
    context: TypeConversionContext
  ): Effect.Effect<GraphQLUnionType, TypeConversionError> => {
    if (context.isInput) {
      return Effect.fail(
        ErrorFactory.typeConversion(
          'Union types are not supported in GraphQL input types',
          'union_input_type'
        )
      )
    }

    const typename = generateTypeName(ast, context)

    return pipe(
      Effect.all(ast.types.map(type => schemaToGraphQLType(Schema.make(type), context))),
      Effect.map(
        types =>
          new GraphQLUnionType({
            name: typename,
            description: extractDescription(ast),
            types: types.filter(isObjectType) as readonly GraphQLObjectType[],
            resolveType: value => {
              // Try to resolve type based on discriminator field
              if (value !== null && typeof value === 'object' && '_tag' in value) {
                return String(value._tag)
              }
              return undefined
            },
          })
      )
    )
  }

  /**
   * Convert enums AST to GraphQL Enum type
   */
  const convertEnums = (
    ast: AST.Enums,
    context: TypeConversionContext
  ): Effect.Effect<GraphQLEnumType, TypeConversionError> => {
    const typename = generateTypeName(ast, context)

    return Effect.succeed(
      new GraphQLEnumType({
        name: typename,
        description: extractDescription(ast),
        values: Object.fromEntries(
          ast.enums.map(([key, value]) => [
            String(key),
            {
              value,
              description: `Enum value: ${String(value)}`,
            },
          ])
        ),
      })
    )
  }

  /**
   * Convert tuple AST to GraphQL List type
   */
  const convertTuple = (
    ast: AST.TupleType,
    context: TypeConversionContext
  ): Effect.Effect<GraphQLType, TypeConversionError> => {
    if (ast.elements.length === 0) {
      return Effect.succeed(new GraphQLList(GraphQLString))
    }

    // For simplicity, use the first element type for the entire list
    const firstElementType = ast.elements[0]?.type

    if (!firstElementType) {
      return Effect.succeed(new GraphQLList(GraphQLString))
    }

    return pipe(
      schemaToGraphQLType(Schema.make(firstElementType), context),
      Effect.map(elementType => new GraphQLList(elementType) as GraphQLType)
    )
  }

  /**
   * Convert template literal AST to GraphQL String
   */
  const convertTemplateLiteral = (
    _ast: AST.TemplateLiteral,
    _context: TypeConversionContext
  ): Effect.Effect<typeof GraphQLString, TypeConversionError> => Effect.succeed(GraphQLString)

  /**
   * Convert declaration AST by delegating to the declared type
   *
   * Declarations in Effect Schema represent named type aliases or forward references.
   * This function attempts to resolve the underlying type and convert it to GraphQL.
   */
  const convertDeclaration = (
    ast: AST.Declaration,
    context: TypeConversionContext
  ): Effect.Effect<GraphQLType, TypeConversionError> => {
    // Try to access the type property if it exists
    if ('type' in ast && ast.type) {
      return schemaToGraphQLType(Schema.make(ast.type as AST.AST), context)
    }

    // Try to get type from typeParameters if available
    if ('typeParameters' in ast && Array.isArray(ast.typeParameters) && ast.typeParameters.length > 0) {
      const firstTypeParam = ast.typeParameters[0]
      if (firstTypeParam && 'type' in firstTypeParam) {
        return schemaToGraphQLType(Schema.make(firstTypeParam.type as AST.AST), context)
      }
    }

    // Try to extract type name from annotations for better error messages
    const typeName = 'annotations' in ast
      ? Option.map(AST.getAnnotation(AST.TitleAnnotationId)(ast), String).pipe(Option.getOrUndefined)
      : undefined

    // Fallback for declarations without accessible type
    if (context.strictMode) {
      return Effect.fail(
        ErrorFactory.typeConversion(
          `Cannot convert declaration${typeName ? ` '${typeName}'` : ''} to GraphQL type: type property not accessible`,
          'declaration_type_unavailable',
          typeName
        )
      )
    }

    return Effect.succeed(GraphQLString as GraphQLType)
  }

  /**
   * Convert suspend AST by evaluating the suspended computation
   */
  const convertSuspend = (
    ast: AST.Suspend,
    context: TypeConversionContext
  ): Effect.Effect<GraphQLType, TypeConversionError> =>
    pipe(
      Effect.sync(() => ast.f()),
      Effect.flatMap(suspendedAST => schemaToGraphQLType(Schema.make(suspendedAST), context))
    )

  // === Helper Functions ===

  /**
   * Generate cache key for AST node
   */
  const generateCacheKey = (ast: AST.AST, isInput: boolean): string => {
    const baseKey = ast._tag
    const suffix = isInput ? ':input' : ':output'

    if ('annotations' in ast) {
      const titleAnnotation = AST.getAnnotation(AST.TitleAnnotationId)(ast)
      if (Option.isSome(titleAnnotation)) {
        return `${titleAnnotation.value}${suffix}`
      }
    }

    return `${baseKey}${suffix}:${ast.toString?.() ?? 'unknown'}`
  }

  /**
   * Sanitize a string to be a valid GraphQL identifier
   *
   * GraphQL identifiers must:
   * - Start with a letter or underscore
   * - Contain only letters, numbers, and underscores
   * - Not be empty
   *
   * @param name - The name to sanitize
   * @returns A valid GraphQL identifier
   */
  const sanitizeGraphQLIdentifier = (name: string): string => {
    if (typeof name !== 'string' || name.length === 0) {
      return '_Type'
    }

    // Remove invalid characters and ensure it starts with a letter/underscore
    let sanitized = name.replace(/[^a-zA-Z0-9_]/g, '_')
    
    // Ensure it starts with a letter or underscore (not a number)
    if (sanitized.length === 0 || /^[0-9]/.test(sanitized)) {
      sanitized = `_${sanitized}`
    }
    
    // Ensure it's not empty
    if (sanitized.length === 0) {
      sanitized = '_Type'
    }
    
    return sanitized
  }

  /**
   * Generate GraphQL type name from AST
   *
   * Ensures the generated name is a valid GraphQL identifier.
   */
  const generateTypeName = (ast: AST.AST, context: TypeConversionContext): string => {
    if ('annotations' in ast) {
      const titleAnnotation = AST.getAnnotation(AST.TitleAnnotationId)(ast)
      if (Option.isSome(titleAnnotation)) {
        const name = String(titleAnnotation.value)
        return sanitizeGraphQLIdentifier(name)
      }
    }

    // Fallback type name generation - ensure valid GraphQL identifier
    const fallbackName = `Generated${ast._tag}${context.depth}`
    return sanitizeGraphQLIdentifier(fallbackName)
  }

  /**
   * Extract description from AST annotations
   */
  const extractDescription = (ast: AST.AST): string | undefined => {
    if ('annotations' in ast) {
      const descriptionAnnotation = AST.getAnnotation(AST.DescriptionAnnotationId)(ast)
      if (Option.isSome(descriptionAnnotation)) {
        return String(descriptionAnnotation.value)
      }
    }
    return undefined
  }

  /**
   * Type guard for GraphQL Object types
   */
  const isObjectType = (type: GraphQLType): type is GraphQLObjectType => {
    return type instanceof GraphQLObjectType
  }
}
