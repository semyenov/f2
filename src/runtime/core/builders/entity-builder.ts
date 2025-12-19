import { Effect, pipe } from 'effect'
import * as Schema from 'effect/Schema'
import {
  GraphQLID,
  isOutputType as isGraphQLOutputType,
  type GraphQLOutputType,
  type GraphQLResolveInfo,
} from 'graphql'
import type {
  EntityDirective,
  EntityKey,
  EntityMetadata,
  ValidatedEntity,
} from '../../../api/advanced/strict.js'
import type { InferReference, InferType } from '../../schema/types/index.js'
import { ASTConversion, createConversionContext } from '../../schema/ast/ast.js'
import { ErrorFactory } from '../errors/errors.js'
import type {
  EntityReferenceResolver,
  EntityResolutionError,
  FederationDirective,
  FederationDirectiveMap,
  FederationEntity,
  FieldResolutionError,
  FieldResolver,
  FieldResolverMap,
  TypeConversionError,
  ValidationError,
} from '../types/types.js'

/**
 * Type-safe schema context adaptation utility
 * 
 * Adapts a schema's Context and Encoded type parameters to match expected types.
 * This utility function provides a documented, centralized way to handle schema
 * type parameter conversions that are necessary for type inference but safe at runtime.
 * 
 * **Safety Guarantees:**
 * - The Type parameter (actual runtime data type) remains unchanged
 * - Context and Encoded parameters are compile-time only and don't affect runtime behavior
 * - This conversion is used only for type system compatibility, not for actual data transformation
 * 
 * @template TType - The schema's Type parameter (output type)
 * @template TNewContext - The desired Context type
 * @template TNewEncoded - The desired Encoded type
 */
function adaptSchemaContext<TType, TNewContext, TNewEncoded>(
  schema: Schema.Schema<TType, unknown, unknown> | Schema.Schema.Any
): Schema.Schema<TType, TNewContext, TNewEncoded> {
  // Type conversion is necessary because Effect Schema's type system is invariant
  // for Context and Encoded parameters. However, this is safe because:
  // 1. We're only changing compile-time type parameters, not runtime behavior
  // 2. The Type parameter (actual data type) remains the same
  // 3. Context and Encoded are used for type inference only, not runtime validation
  // 4. This pattern is necessary to bridge different schema type signatures in the builder
  return schema as unknown as Schema.Schema<TType, TNewContext, TNewEncoded>
}

/**
 * Federation Entity Builder with full Apollo Federation 2.x directive support
 *
 * A fluent builder for creating federated GraphQL entities with comprehensive directive support,
 * Effect-based error handling, and type-safe field resolution.
 *
 * ## Features
 * - 🏗️ **Fluent Builder Pattern**: Chainable methods for entity configuration
 * - 🌐 **Full Federation 2.x Support**: All directives (@shareable, @inaccessible, @tag, @override, @external, @requires, @provides)
 * - ⚡ **Effect-Based Operations**: Type-safe error handling with Effect.Effect
 * - 🔒 **Type Safety**: Generic constraints ensure compile-time validation
 * - 🛡️ **Directive Validation**: Automatic conflict detection and validation
 * - 🎯 **Reference Resolution**: Seamless entity resolution across subgraphs
 *
 * ## Basic Usage
 *
 * ```typescript
 * import { createEntityBuilder } from '@cqrs/federation'
 * import { Effect } from 'effect'
 * import * as Schema from 'effect/Schema'
 *
 * // Define entity schema
 * const UserSchema = Schema.Struct({
 *   id: Schema.String,
 *   email: Schema.String,
 *   name: Schema.String,
 *   avatar: Schema.String
 * })
 *
 * // Build federated entity
 * const userEntity = createEntityBuilder('User', UserSchema, ['id'])
 *   .withShareableField('name')
 *   .withInaccessibleField('email')
 *   .withTaggedField('avatar', ['public', 'cdn'])
 *   .withReferenceResolver(resolveUserFromReference)
 *   .build()
 * ```
 *
 * ## Advanced Directive Usage
 *
 * ```typescript
 * // Override field from another subgraph
 * const productEntity = createEntityBuilder('Product', ProductSchema, ['id'])
 *   .withOverrideField('price', 'inventory-service', resolvePriceFromInventory)
 *   .withRequiredFields('availability', 'id sku', resolveAvailability)
 *   .withProvidedFields('summary', 'name description', resolveSummary)
 *   .build()
 * ```
 *
 * ## Type Parameters
 * @template TSource - Source data type (e.g., from database or API)
 * @template TContext - GraphQL execution context type containing services, user info, etc.
 * @template TResult - Resolved entity type returned to GraphQL clients
 * @template TReference - Reference type containing key fields for entity resolution
 *
 * @category Entity Builders
 * @see {@link createEntityBuilder} - Factory function for creating entity builders
 * @see {@link https://www.apollographql.com/docs/federation/entities/ | Apollo Federation Entities}
 * @see {@link https://effect.website/docs/essentials/effect-type | Effect Documentation}
 */
export class FederationEntityBuilder<
  TSource extends Record<string, unknown> = Record<string, unknown>,
  TContext = Record<string, unknown>,
  TResult = TSource,
  TReference = TSource,
  TExtensions = Record<string, unknown>,
> {
  constructor(
    private readonly typename: string,
    // Schema types require flexibility for proper type inference
    // Using Schema.Schema.Any allows accepting any schema while maintaining type safety
    private readonly schema: Schema.Schema<TSource, TSource, never> | Schema.Schema.Any,
    private readonly keyFields: ReadonlyArray<keyof TSource>,
    private readonly directiveMap: FederationDirectiveMap = {},
    private readonly fieldResolvers: FieldResolverMap<TResult, TContext> = {},
    private readonly referenceResolver?: EntityReferenceResolver<TResult, TContext, TReference>,
    private readonly extensions?: Record<string, unknown>
  ) {
    this.validateConstructorArgs()
  }

  private validateConstructorArgs(): void {
    if (!this.typename?.trim()) {
      throw new Error('Typename cannot be empty')
    }
    if (!this.keyFields?.length) {
      throw new Error('Key fields cannot be empty')
    }
  }

  /**
   * Marks a field as @shareable, indicating it can be resolved by multiple subgraphs
   *
   * The @shareable directive allows multiple subgraphs to define and resolve the same field.
   * This is useful for common fields that can be computed by different services.
   *
   * @example Basic shareable field
   * ```typescript
   * const entity = createEntityBuilder('Product', ProductSchema, ['id'])
   *   .withShareableField('name') // Multiple subgraphs can resolve 'name'
   *   .build()
   * ```
   *
   * @example Shareable field with custom resolver
   * ```typescript
   * const entity = createEntityBuilder('User', UserSchema, ['id'])
   *   .withShareableField('displayName', (user, args, context) =>
   *     Effect.succeed(`${user.firstName} ${user.lastName}`)
   *   )
   *   .build()
   * ```
   *
   * @param field - Field name to mark as shareable
   * @param resolver - Optional custom resolver for this field
   * @returns New builder instance with the shareable directive applied
   * @see {@link https://www.apollographql.com/docs/federation/federated-types/federated-directives/#shareable | @shareable Directive}
   */
  withShareableField<TFieldName extends keyof TResult>(
    field: TFieldName,
    resolver?: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    return this.addDirective(
      String(field),
      {
        type: '@shareable',
      },
      resolver
    )
  }

  /**
   * Marks a field as @inaccessible, hiding it from the public schema while keeping it available for federation
   *
   * The @inaccessible directive prevents a field from appearing in the supergraph schema
   * but allows it to be used internally for federation operations like @requires and @provides.
   *
   * @example Hide sensitive internal field
   * ```typescript
   * const entity = createEntityBuilder('User', UserSchema, ['id'])
   *   .withInaccessibleField('internalId') // Hidden from public API
   *   .withInaccessibleField('auditLog')   // Internal tracking field
   *   .build()
   * ```
   *
   * @example Use inaccessible field in other directives
   * ```typescript
   * const entity = createEntityBuilder('Order', OrderSchema, ['id'])
   *   .withInaccessibleField('userId')  // Hidden but available for federation
   *   .withRequiredFields('total', 'userId', calculateTotal) // Can reference userId
   *   .build()
   * ```
   *
   * @param field - Field name to mark as inaccessible
   * @param resolver - Optional custom resolver for this field
   * @returns New builder instance with the inaccessible directive applied
   * @see {@link https://www.apollographql.com/docs/federation/federated-types/federated-directives/#inaccessible | @inaccessible Directive}
   */
  withInaccessibleField<TFieldName extends keyof TResult>(
    field: TFieldName,
    resolver?: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    return this.addDirective(
      String(field),
      {
        type: '@inaccessible',
      },
      resolver
    )
  }

  /**
   * Marks field with @tag - Metadata tags for schema organization and tooling
   *
   * The @tag directive allows you to apply arbitrary string metadata to schema elements.
   * This is useful for schema organization, filtering, and tooling integration.
   *
   * @example Basic field tagging
   * ```typescript
   * const entity = createEntityBuilder('User', UserSchema, ['id'])
   *   .withTaggedField('avatar', ['public', 'cdn'])     // Mark as public CDN field
   *   .withTaggedField('preferences', ['internal'])      // Internal-only field
   *   .build()
   * ```
   *
   * @example Multi-environment tagging
   * ```typescript
   * const entity = createEntityBuilder('Product', ProductSchema, ['id'])
   *   .withTaggedField('betaFeatures', ['beta', 'experimental'])
   *   .withTaggedField('adminOnly', ['admin', 'restricted'])
   *   .build()
   * ```
   *
   * @param field - Field name to tag
   * @param tags - Array of tag strings (cannot be empty)
   * @param resolver - Optional custom resolver for this field
   * @returns New builder instance with the tag directive applied
   * @throws Error if tags array is empty
   * @see {@link https://www.apollographql.com/docs/federation/federated-types/federated-directives/#tag | @tag Directive}
   */
  withTaggedField<TFieldName extends keyof TResult>(
    field: TFieldName,
    tags: ReadonlyArray<string>,
    resolver?: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    if (!tags.length) {
      throw new Error('Tags array cannot be empty')
    }

    return this.addDirective(
      String(field),
      {
        type: '@tag',
        args: { names: tags },
      },
      resolver
    )
  }

  /**
   * Marks field with @override - Overrides field resolution from another subgraph
   *
   * The @override directive indicates that the current subgraph is taking over
   * responsibility for resolving a particular field from the specified subgraph.
   * This allows for gradual transfer of field ownership between services.
   *
   * @example Basic field override
   * ```typescript
   * const entity = createEntityBuilder('Product', ProductSchema, ['id'])
   *   .withOverrideField('price', 'legacy-service',
   *     (product, args, context) =>
   *       context.pricingService.getPrice(product.id)
   *   )
   *   .build()
   * ```
   *
   * @example Service ownership transfer
   * ```typescript
   * // Taking over user profile management from auth service
   * const userEntity = createEntityBuilder('User', UserSchema, ['id'])
   *   .withOverrideField('profile', 'auth-service', resolveUserProfile)
   *   .withOverrideField('preferences', 'auth-service', resolveUserPreferences)
   *   .build()
   * ```
   *
   * @param field - Field name to override
   * @param fromSubgraph - Name of the subgraph being overridden (cannot be empty)
   * @param resolver - Custom resolver implementing the override logic (required)
   * @returns New builder instance with the override directive applied
   * @throws Error if fromSubgraph is empty
   * @see {@link https://www.apollographql.com/docs/federation/federated-types/federated-directives/#override | @override Directive}
   */
  withOverrideField<TFieldName extends keyof TResult>(
    field: TFieldName,
    fromSubgraph: string,
    resolver: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    if (!fromSubgraph?.trim()) {
      throw new Error('fromSubgraph cannot be empty')
    }

    return this.addDirective(
      String(field),
      {
        type: '@override',
        args: { from: fromSubgraph },
      },
      resolver
    )
  }

  /**
   * Marks field as @external - Field is defined in another subgraph but needed locally
   *
   * The @external directive indicates that a field is not resolved by the current subgraph
   * but is defined elsewhere and needed for federation operations like @requires and @provides.
   * External fields are typically used as dependencies for computed fields.
   *
   * @example Using external field as dependency
   * ```typescript
   * const entity = createEntityBuilder('Order', OrderSchema, ['id'])
   *   .withExternalField('userId')      // Defined in user service
   *   .withExternalField('productId')   // Defined in product service
   *   .withRequiredFields('total', 'userId productId', calculateOrderTotal)
   *   .build()
   * ```
   *
   * @example Complex federation with external dependencies
   * ```typescript
   * const entity = createEntityBuilder('Review', ReviewSchema, ['id'])
   *   .withExternalField('productName')     // From product service
   *   .withExternalField('userName')        // From user service
   *   .withProvidedFields('summary', 'productName userName', generateSummary)
   *   .build()
   * ```
   *
   * @param field - Field name to mark as external (must exist in schema)
   * @returns New builder instance with the external directive applied
   * @see {@link https://www.apollographql.com/docs/federation/federated-types/federated-directives/#external | @external Directive}
   */
  withExternalField<TFieldName extends keyof TResult>(
    field: TFieldName
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    return this.addDirective(String(field), {
      type: '@external',
    })
  }

  /**
   * Marks field with @requires - Field requires specific fields from base type
   */
  withRequiredFields<TFieldName extends keyof TResult>(
    field: TFieldName,
    requiredFields: string,
    resolver?: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    if (!requiredFields?.trim()) {
      throw new Error('Required fields specification cannot be empty')
    }

    return this.addDirective(
      String(field),
      {
        type: '@requires',
        args: { fields: requiredFields },
      },
      resolver
    )
  }

  /**
   * Marks field with @provides - Field provides specific fields to base type
   */
  withProvidedFields<TFieldName extends keyof TResult>(
    field: TFieldName,
    providedFields: string,
    resolver?: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    if (!providedFields?.trim()) {
      throw new Error('Provided fields specification cannot be empty')
    }

    return this.addDirective(
      String(field),
      {
        type: '@provides',
        args: { fields: providedFields },
      },
      resolver
    )
  }

  /**
   * Add a custom field resolver without directives
   */
  withField<TFieldName extends keyof TResult>(
    field: TFieldName,
    resolver: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    return new FederationEntityBuilder(
      this.typename,
      this.schema,
      this.keyFields,
      this.directiveMap,
      {
        ...this.fieldResolvers,
        [field]: resolver,
      } satisfies FieldResolverMap<TResult, TContext>,
      this.referenceResolver,
      this.extensions
    )
  }

  /**
   * Set the reference resolver for entity resolution
   */
  withReferenceResolver<TReference>(
    resolver: EntityReferenceResolver<TResult, TContext, TReference>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    return new FederationEntityBuilder(
      this.typename,
      this.schema,
      this.keyFields,
      this.directiveMap,
      this.fieldResolvers,
      resolver,
      this.extensions
    )
  }

  /**
   * Type-safe reference resolver with automatic type inference
   *
   * Enhanced version of `withReferenceResolver` that automatically infers types from
   * the Effect Schema, providing compile-time type safety and IDE autocomplete.
   *
   * The resolver function receives:
   * - `reference`: Automatically inferred reference type containing only key fields
   * - `context`: GraphQL execution context
   * - `info`: GraphQL resolve info
   *
   * The return type is automatically validated against the schema at compile time.
   *
   * @example Basic type-safe reference resolver
   * ```typescript
   * const UserSchema = Schema.Struct({
   *   id: Schema.String,
   *   email: Schema.String,
   *   name: Schema.String
   * })
   *
   * const userEntity = createEntityBuilder('User', UserSchema, ['id'])
   *   .withTypeSafeReferenceResolver((ref, context) => {
   *     // ref is automatically typed as { id: string }
   *     // Return type must match UserSchema structure
   *     return Effect.succeed({
   *       id: ref.id,
   *       email: `user-${ref.id}@example.com`,
   *       name: 'John Doe'
   *     })
   *   })
   *   .build()
   * ```
   *
   * @example With context usage
   * ```typescript
   * interface AppContext {
   *   userService: UserService
   * }
   *
   * const userEntity = createEntityBuilder('User', UserSchema, ['id'])
   *   .withTypeSafeReferenceResolver((ref, context) => {
   *     // context is typed as AppContext
   *     return context.userService.getUser(ref.id)
   *   })
   *   .build()
   * ```
   *
   * @param resolver - Type-safe resolver function with inferred types
   * @returns New builder instance with type-safe reference resolver
   * @see {@link InferReference} - Type utility for reference type inference
   * @see {@link InferType} - Type utility for return type inference
   *
   * @category Type-Safe API
   */
  withTypeSafeReferenceResolver<TInferredReference = InferReference<typeof this.schema, typeof this.keyFields>>(
    resolver: (
      reference: TInferredReference,
      context: TContext,
      info: GraphQLResolveInfo
    ) => Effect.Effect<TResult, EntityResolutionError>
  ): FederationEntityBuilder<TSource, TContext, TResult, TInferredReference> {
    // Type-safe resolver that infers reference type from schema and keyFields
    // The resolver signature matches EntityReferenceResolver, so we can use it directly
    // Type assertion is safe because the function signatures are compatible
    return this.withReferenceResolver(resolver as EntityReferenceResolver<TResult, TContext, TInferredReference>)
  }

  /**
   * Type-safe field resolver with automatic type inference
   *
   * Enhanced version of `withField` that automatically infers the return type from
   * the schema field type, providing compile-time validation.
   *
   * @example Basic type-safe field resolver
   * ```typescript
   * const UserSchema = Schema.Struct({
   *   id: Schema.String,
   *   email: Schema.String,
   *   displayName: Schema.String
   * })
   *
   * const userEntity = createEntityBuilder('User', UserSchema, ['id'])
   *   .withTypeSafeFieldResolver('displayName', (user, args, context) => {
   *     // Return type must be string (matching Schema.String)
   *     return Effect.succeed(`${user.firstName} ${user.lastName}`)
   *   })
   *   .build()
   * ```
   *
   * @param field - Field name to add resolver for
   * @param resolver - Type-safe resolver function with inferred return type
   * @returns New builder instance with type-safe field resolver
   *
   * @category Type-Safe API
   */
  withTypeSafeFieldResolver<TFieldName extends keyof TResult>(
    field: TFieldName,
    resolver: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    return this.withField(field, resolver)
  }

  /**
   * Add extension metadata to the entity
   */
  withExtensions(
    extensions: Record<string, unknown>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    return new FederationEntityBuilder<TSource, TContext, TResult, TReference, TExtensions>(
      this.typename,
      this.schema,
      this.keyFields,
      this.directiveMap,
      this.fieldResolvers,
      this.referenceResolver,
      { ...this.extensions, ...extensions }
    )
  }

  /**
   * Internal method to add directives with validation
   */
  private addDirective<TFieldName extends keyof TResult>(
    field: TFieldName | string,
    directive: FederationDirective,
    resolver?: FieldResolver<TResult, TContext, TResult[TFieldName]>
  ): FederationEntityBuilder<TSource, TContext, TResult, TReference> {
    // Convert field to string for validation and map operations
    const fieldName = String(field)
    
    // Validate directive conflicts
    this.validateDirectiveConflicts(fieldName, directive)

    const existingDirectives = this.directiveMap[fieldName] ?? []
    const newDirectiveMap = {
      ...this.directiveMap,
      [fieldName]: [...existingDirectives, directive],
    }

    const newFieldResolvers = resolver
      ? ({
          ...this.fieldResolvers,
          [field]: resolver,
        } as FieldResolverMap<TResult, TContext>)
      : this.fieldResolvers

    return new FederationEntityBuilder(
      this.typename,
      this.schema,
      this.keyFields,
      newDirectiveMap,
      newFieldResolvers,
      this.referenceResolver,
      this.extensions
    )
  }

  /**
   * Validate directive conflicts and usage rules
   */
  private validateDirectiveConflicts(field: string, newDirective: FederationDirective): void {
    const existingDirectives = this.directiveMap[field] ?? []

    // Check for conflicting directives
    const conflicts = [
      ['@shareable', '@override'],
      ['@inaccessible', '@shareable'],
      ['@external', '@override'],
    ]

    for (const [dir1, dir2] of conflicts) {
      const hasFirst = existingDirectives.some(d => d.type === dir1) || newDirective.type === dir1
      const hasSecond = existingDirectives.some(d => d.type === dir2) || newDirective.type === dir2

      if (hasFirst && hasSecond) {
        throw new Error(
          `Conflicting directives: ${dir1} and ${dir2} cannot be used together on field ${field}`
        )
      }
    }

    // Prevent duplicate directives
    if (existingDirectives.some(d => d.type === newDirective.type)) {
      throw new Error(`Directive ${newDirective.type} is already applied to field ${field}`)
    }
  }

  /**
   * Build the complete federation entity with Effect-based resolution
   */
  build(): Effect.Effect<
    ValidatedEntity<TSource, TContext, TResult>,
    ValidationError | TypeConversionError
  > {
    return pipe(
      this.validateBuildRequirements(),
      Effect.flatMap(() => this.createFederationEntity())
    )
  }

  /**
   * Validate that all required components are present for building
   */
  private validateBuildRequirements(): Effect.Effect<void, ValidationError> {
    // Reference resolver is only required if the entity has federation directives
    const hasFederationDirectives = Object.values(this.directiveMap).some(directives =>
      directives.some(d => ['@key', '@requires', '@provides', '@external'].includes(d.type))
    )

    if (hasFederationDirectives && !this.referenceResolver) {
      return Effect.fail(
        ErrorFactory.validation(
          'Reference resolver is required for entities with federation directives',
          'referenceResolver'
        )
      )
    }

    // Validate that override fields have resolvers
    for (const [field, directives] of Object.entries(this.directiveMap)) {
      const hasOverride = directives.some(d => d.type === '@override')
      if (hasOverride && !(field in this.fieldResolvers)) {
        return Effect.fail(
          ErrorFactory.validation(
            `Override field '${field}' requires a resolver`,
            'fieldResolver',
            field
          )
        )
      }
    }

    return Effect.succeed(undefined)
  }

  /**
   * Get GraphQL type for a specific field from the schema
   */
  private getFieldGraphQLType(
    fieldName: string,
    context = createConversionContext(false)
  ): Effect.Effect<GraphQLOutputType, TypeConversionError> {
    const ast = this.schema.ast

    // Try to extract field type from TypeLiteral (Struct)
    if (ast._tag === 'TypeLiteral' && 'propertySignatures' in ast) {
      const propSig = ast.propertySignatures.find(ps => String(ps.name) === fieldName)
      if (propSig) {
        return pipe(
          ASTConversion.schemaToGraphQLType(Schema.make(propSig.type), context),
          Effect.map(type => {
            if (isGraphQLOutputType(type)) {
              return type
            }
            // Fallback to GraphQLID for input types (shouldn't happen for output context)
            return GraphQLID
          })
        )
      }
    }

    // Fallback: convert entire schema and use GraphQLID for keys
    // This is a reasonable default since most entity keys are IDs
    return Effect.succeed(GraphQLID)
  }

  /**
   * Create the federation entity instance
   */
  private createFederationEntity(): Effect.Effect<
    ValidatedEntity<TSource, TContext, TResult>,
    TypeConversionError
  > {
    const self = this
    return Effect.gen(function* () {
      // Convert FederationDirectiveMap to EntityDirective[]
      const directives: EntityDirective[] = Object.entries(self.directiveMap).flatMap(
        ([fieldName, fieldDirectives]) =>
          fieldDirectives.map(directive => ({
            name: directive.type.replace('@', ''),
            args: directive.args ?? {},
            applicableFields: [fieldName],
          }))
      )

      // Convert key fields to EntityKey[] with proper GraphQL types
      const conversionContext = createConversionContext(false)
      const keys: EntityKey[] = yield* Effect.all(
        self.keyFields.map(field =>
          pipe(
            self.getFieldGraphQLType(String(field), conversionContext),
            Effect.map(type => ({
              field: String(field),
              type,
              isComposite: self.keyFields.length > 1,
            }))
          )
        )
      )

      // Create metadata
      const metadata: EntityMetadata = {
        typename: self.typename,
        version: '2.0.0',
        createdAt: new Date(),
        validationLevel: 'strict',
        dependencies: [],
      }

      // Convert field resolvers to GraphQL resolvers
      // GraphQL field resolvers return field values, not full entities
      const resolvers: Record<
        string,
        (
          source: TSource,
          args: unknown,
          context: TContext,
          info: GraphQLResolveInfo
        ) => Effect.Effect<unknown, FieldResolutionError, never>
      > = {}
      
      // Type-safe helper to iterate over field resolvers
      const fieldNames = Object.keys(self.fieldResolvers) as Array<keyof typeof self.fieldResolvers>
      for (const fieldName of fieldNames) {
        const resolver = self.fieldResolvers[fieldName]
        if (typeof resolver === 'function') {
          resolvers[String(fieldName)] = (
            source: TSource,
            args: unknown,
            context: TContext,
            info: GraphQLResolveInfo
          ) =>
            Effect.gen(function* () {
              // Type assertions needed because:
              // 1. source is TSource (from GraphQL parent), but resolver expects TResult
              // 2. In most cases TSource === TResult, but we allow them to differ for flexibility
              // 3. args is unknown from GraphQL, but resolver expects Record<string, unknown>
              const typedSource = source as unknown as TResult
              const typedArgs = args as Record<string, unknown>
              
              // Resolver returns Effect.Effect<TResult[keyof TResult], FieldResolutionError>
              // GraphQL field resolvers return field values, which is what we want
              const fieldValue = yield* resolver(
                typedSource,
                typedArgs,
                context,
                info
              )
              // Return the field value directly - no need to wrap as TResult
              return fieldValue
            })
        }
      }

      // Schema type conversion: from Schema<TSource, TSource, never> to Schema<TSource, TContext, TResult>
      // This is safe because:
      // 1. TContext defaults to Record<string, unknown> which is compatible
      // 2. TResult defaults to TSource which matches the schema's Type parameter
      // 3. The Context parameter (never -> TContext) difference is acceptable since we're not using context for validation
      // 4. The Encoded parameter (TSource -> TContext) is compatible as TContext extends Record<string, unknown>
      const schemaForEntity = adaptSchemaContext<TSource, TContext, TResult>(self.schema)
      
      const entity: ValidatedEntity<TSource, TContext, TResult> & {
        key: string[]
      } = {
        typename: self.typename,
        schema: schemaForEntity,
        keys,
        directives,
        resolvers,
        metadata,
        // Add compatible key property for tests
        key: keys.map(k => k.field),
      }

      return entity
    })
  }

  /**
   * Validate entity reference using key fields
   */
  private validateReference(reference: TReference): Effect.Effect<TReference, ValidationError> {
    return pipe(
      Effect.succeed(this.keyFields),
      Effect.flatMap(keys =>
        Effect.all(
          keys.map(key =>
            typeof reference === 'object' &&
            reference !== null &&
            key in reference &&
            reference[key as keyof TReference] !== undefined
              ? Effect.succeed(reference[key as keyof TReference])
              : Effect.fail(
                  ErrorFactory.validation(
                    `Missing key field: ${String(key)} in reference. Expected keys: ${this.keyFields.map((k: keyof TSource) => String(k)).join(', ')}`,
                    String(key),
                    reference
                  )
                )
          )
        )
      ),
      Effect.map(() => reference)
    )
  }

  /**
   * Create a default reference resolver that validates key fields
   */
  createDefaultReferenceResolver(): EntityReferenceResolver<TResult, TContext, TReference> {
    return (reference: TReference, context: TContext, info: GraphQLResolveInfo) =>
      pipe(
        this.validateReference(reference),
        Effect.flatMap(validRef => this.resolveEntityFromReference(validRef, context, info)),
        Effect.catchAll(error =>
          Effect.fail(
            ErrorFactory.entityResolution(
              `Failed to resolve ${this.typename} entity`,
              this.typename,
              String(reference),
              error
            )
          )
        )
      )
  }

  /**
   * Template method for entity resolution - can be overridden by subclasses
   */
  protected resolveEntityFromReference(
    reference: TReference,
    _context: TContext,
    _info: GraphQLResolveInfo
  ): Effect.Effect<TResult, EntityResolutionError> {
    // Default implementation returns the reference as-is
    // Subclasses should override this method for actual data fetching
    return Effect.succeed(reference as unknown as TResult)
  }
}

/**
 * Factory function for creating entity builders with automatic type inference
 *
 * Automatically infers types from the Effect Schema, eliminating the need for
 * explicit type parameters. Types are inferred as follows:
 * - TSource: Inferred from the schema's type parameter
 * - TResult: Same as TSource (can be customized via builder methods)
 * - TReference: Inferred from keyFields using InferReference utility
 *
 * @example Type inference
 * ```typescript
 * const UserSchema = Schema.Struct({
 *   id: Schema.String,
 *   email: Schema.String,
 *   name: Schema.String
 * })
 *
 * // Types are automatically inferred - no need to specify generics!
 * const builder = createEntityBuilder('User', UserSchema, ['id'])
 * // builder is typed as FederationEntityBuilder<
 * //   { id: string; email: string; name: string },
 * //   Record<string, unknown>,
 * //   { id: string; email: string; name: string },
 * //   { id: string }  // <-- Automatically inferred from keyFields
 * // >
 * ```
 */
export const createEntityBuilder = <
  const TSchema extends Schema.Schema.Any,
  const TKeyFields extends ReadonlyArray<keyof InferType<TSchema>>,
>(
  typename: string,
  schema: TSchema,
  keyFields: TKeyFields
): FederationEntityBuilder<
  InferType<TSchema>,
  Record<string, unknown>,
  InferType<TSchema>,
  InferReference<TSchema, TKeyFields>
> => {
  // Adapt schema for constructor: from Schema.Schema.Any to Schema<TSource, TSource, never>
  // This is safe because:
  // 1. We're only using the schema for type inference, not runtime validation
  // 2. The Context parameter change (unknown -> never) is acceptable for inference
  // 3. The Encoded parameter is set to match Type for simplicity in the builder
  const typedSchema = adaptSchemaContext<InferType<TSchema>, InferType<TSchema>, never>(schema)
  
  return new FederationEntityBuilder<
    InferType<TSchema>,
    Record<string, unknown>,
    InferType<TSchema>,
    InferReference<TSchema, TKeyFields>
  >(
    typename,
    typedSchema,
    keyFields as ReadonlyArray<keyof InferType<TSchema>>
  )
}

/**
 * Convert ValidatedEntity to FederationEntity for compatibility
 */
export const toFederationEntity = <
  TSource = Record<string, unknown>,
  TContext = Record<string, unknown>,
  TResult = TSource,
  TReference = Record<string, unknown>,
>(
  validatedEntity: ValidatedEntity<TSource, TContext, TResult>,
  referenceResolver?: EntityReferenceResolver<TResult, TContext, TReference>
): FederationEntity<TSource, TContext, TResult, TReference> => {
  // Build directives map
  const directivesMap: Record<string, FederationDirective[]> = {}

  for (const directive of validatedEntity.directives) {
    if (directive.applicableFields) {
      for (const field of directive.applicableFields) {
        // Validate directive name and create typed directive
        const directiveName = directive.name
        const validDirectiveTypes = ['shareable', 'inaccessible', 'tag', 'override', 'external', 'provides', 'requires'] as const
        const typedDirectiveName = validDirectiveTypes.find(type => type === directiveName)
        if (!typedDirectiveName) {
          continue // Skip invalid directives
        }
        const directiveType = `@${typedDirectiveName}` as FederationDirective['type']
        const emptyArray: FederationDirective[] = []
        directivesMap[field] = [
          ...(directivesMap[field] ?? emptyArray),
          {
            type: directiveType,
            args: directive.args,
          } satisfies FederationDirective,
        ]
      }
    }
  }

  // Convert to readonly FederationDirectiveMap
  const directives: FederationDirectiveMap =
    Object.keys(directivesMap).length > 0
      ? Object.fromEntries(
          Object.entries(directivesMap).map(([key, value]) => [
            key,
            value satisfies ReadonlyArray<FederationDirective>,
          ])
        )
      : {}

  return {
    typename: validatedEntity.typename,
    key: validatedEntity.keys.map(k => k.field),
    // Schema type conversion: from Schema<TSource, TContext, TResult> to Schema<TSource, TResult>
    // FederationEntity expects Schema<TSource, TResult> which means Schema<TSource, TResult, unknown>
    // This adapts the schema to match FederationEntity's expected type signature
    // The conversion is safe because:
    // 1. Type parameter (TSource) remains the same
    // 2. Encoded parameter change (TContext -> TResult) is acceptable as both are compatible
    // 3. Context parameter change (TResult -> unknown) is safe since Context is compile-time only
    schema: adaptSchemaContext<TSource, TResult, unknown>(
      validatedEntity.schema
    ) as Schema.Schema<TSource, TResult>,
    resolveReference: referenceResolver ?? (() => Effect.succeed({} satisfies Partial<TResult> as TResult)),
    fields: undefined,
    directives: Object.keys(directives).length > 0 ? directives : undefined,
    extensions: undefined,
  }
}
