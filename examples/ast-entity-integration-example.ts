/**
 * @fileoverview Example: AST Conversion with Entity Builder Integration
 *
 * This example demonstrates how AST conversion automatically generates GraphQL types
 * for entity keys when using the entity builder, providing type-safe federation.
 */

import { createEntityBuilder, toFederationEntity } from '../src/runtime/core/index.js'
import { ASTConversion, createConversionContext } from '../src/runtime/schema/index.js'
import * as Effect from 'effect/Effect'
import * as Schema from 'effect/Schema'
import { GraphQLString, GraphQLInt, GraphQLID } from 'graphql'

/**
 * Example 1: Basic Entity with Automatic GraphQL Type Generation
 *
 * When you create an entity with the entity builder, GraphQL types are automatically
 * generated for entity keys using AST conversion.
 */
export const basicEntityExample = Effect.gen(function* () {
  const UserSchema = Schema.Struct({
    id: Schema.String,
    email: Schema.String,
    name: Schema.optional(Schema.String),
  })

  // Create entity builder - GraphQL types for keys are generated automatically
  // Types are automatically inferred from UserSchema and keyFields ['id']
  const builder = createEntityBuilder('User', UserSchema, ['id'])
    .withShareableField('name')
    .withTypeSafeReferenceResolver((reference) =>
      // reference type is automatically inferred as { id: string }
      Effect.succeed({
        id: reference.id,
        email: `user-${reference.id}@example.com`,
        name: 'John Doe',
      })
    )

  // Build the entity - this internally uses AST conversion to generate GraphQL types
  const entity = yield* builder.build()

  // Entity keys now have proper GraphQL types (not empty placeholders)
  console.log('Entity keys:', entity.keys)
  // Output: [{ field: 'id', type: GraphQLString, isComposite: false }]

  // Verify the type is correct
  const keyType = entity.keys[0]?.type
  if (keyType === GraphQLString || keyType === GraphQLID) {
    console.log('✓ Key type is correctly generated')
  }

  return entity
})

/**
 * Example 2: Composite Keys with Multiple Types
 *
 * Entity builders handle composite keys and generate appropriate GraphQL types
 * for each key field.
 */
export const compositeKeyExample = Effect.gen(function* () {
  const OrderSchema = Schema.Struct({
    userId: Schema.String,
    orderId: Schema.String,
    total: Schema.Number,
    status: Schema.String,
  })

  const builder = createEntityBuilder('Order', OrderSchema, ['userId', 'orderId'])
  const entity = yield* builder.build()

  // Both keys have proper GraphQL types
  console.log('Composite keys:', entity.keys)
  // Output: [
  //   { field: 'userId', type: GraphQLString, isComposite: true },
  //   { field: 'orderId', type: GraphQLString, isComposite: true }
  // ]

  return entity
})

/**
 * Example 3: Int Keys with Proper Type Mapping
 *
 * Integer keys are correctly mapped to GraphQLInt types.
 */
export const intKeyExample = Effect.gen(function* () {
  const ProductSchema = Schema.Struct({
    id: Schema.Int,
    name: Schema.String,
    price: Schema.Number,
  })

  const builder = createEntityBuilder('Product', ProductSchema, ['id'])
  const entity = yield* builder.build()

  const keyType = entity.keys[0]?.type
  if (keyType === GraphQLInt || keyType === GraphQLID) {
    console.log('✓ Int key type correctly mapped')
  }

  return entity
})

/**
 * Example 4: End-to-End Integration with Schema Conversion
 *
 * You can use AST conversion directly alongside entity builders to convert
 * full schemas to GraphQL types while entity keys are automatically typed.
 */
export const endToEndExample = Effect.gen(function* () {
  const UserSchema = Schema.Struct({
    id: Schema.String,
    email: Schema.String,
    name: Schema.optional(Schema.String),
  })

  // Create entity with automatic key type generation
  const builder = createEntityBuilder('User', UserSchema, ['id'])
  const entity = yield* builder.build()

  // Also convert the full schema to GraphQL type
  // Types are automatically inferred - no type assertion needed!
  const context = createConversionContext(false)
  const graphqlType = yield* ASTConversion.schemaToGraphQLType(UserSchema, context)

  // Both use the same conversion system, ensuring consistency
  console.log('Entity key type:', entity.keys[0]?.type)
  console.log('Full schema type:', graphqlType)

  return { entity, graphqlType }
})

/**
 * Example 5: Converting to Federation Entity
 *
 * After building an entity with automatic GraphQL types, convert it to
 * a FederationEntity for use in federation composition.
 */
export const federationEntityExample = Effect.gen(function* () {
  const UserSchema = Schema.Struct({
    id: Schema.String,
    email: Schema.String,
  })

  const builder = createEntityBuilder('User', UserSchema, ['id'])
    .withTypeSafeReferenceResolver((reference) =>
      Effect.succeed({
        id: reference.id,
        email: `user-${reference.id}@example.com`,
      })
    )

  const validatedEntity = yield* builder.build()

  // Convert to FederationEntity - GraphQL types are preserved
  const federationEntity = toFederationEntity(validatedEntity as any)

  console.log('Federation entity keys:', federationEntity.key)
  // Output: ['id']

  return federationEntity
})

/**
 * Example 6: Custom Scalar Support
 *
 * You can provide custom scalars to the conversion context, and they'll be
 * used when converting entity key types.
 */
export const customScalarExample = Effect.gen(function* () {
  const { GraphQLScalarType } = yield* Effect.promise(() => import('graphql'))

  // Define custom scalar
  const DateTimeScalar = new GraphQLScalarType({
    name: 'DateTime',
    description: 'ISO 8601 DateTime',
    serialize: (value: unknown) => (value instanceof Date ? value.toISOString() : String(value)),
    parseValue: (value: unknown) => new Date(value as string),
    parseLiteral: (ast: any) => new Date(ast.value),
  })

  const UserSchema = Schema.Struct({
    id: Schema.String,
    createdAt: Schema.Date,
  })

  // Create conversion context with custom scalar
  const context = createConversionContext(false, {
    DateTime: DateTimeScalar,
  })

  // Entity builder uses its own context, but you can verify types match
  // Note: Schema.Date encodes as string, so we use a type assertion to satisfy the builder
  const builder = createEntityBuilder('User', UserSchema, ['id'])
  const entity = yield* builder.build()

  // Convert full schema with custom scalar
  const graphqlType = yield* ASTConversion.schemaToGraphQLType(UserSchema, context)

  return { entity, graphqlType }
})

// Run examples
if (import.meta.main) {
  Effect.runPromise(basicEntityExample)
    .then(() => Effect.runPromise(compositeKeyExample))
    .then(() => Effect.runPromise(intKeyExample))
    .then(() => Effect.runPromise(endToEndExample))
    .then(() => Effect.runPromise(federationEntityExample))
    .then(() => console.log('All examples completed successfully'))
    .catch(console.error)
}

