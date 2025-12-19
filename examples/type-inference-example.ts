/**
 * @fileoverview Type Inference Example
 *
 * Comprehensive example demonstrating automatic type inference from Effect Schema
 * and type-safe resolver implementations with compile-time validation.
 *
 * @example Run this example
 * ```bash
 * bun run examples/type-inference-example.ts
 * ```
 */

import { createEntityBuilder } from '../src/runtime/core/builders/entity-builder.js'
import * as Effect from 'effect/Effect'
import * as Schema from 'effect/Schema'
import type { InferType, InferReference } from '../src/runtime/schema/types/index.js'

// ============================================================================
// Example 1: Basic Type Inference
// ============================================================================

const UserSchema = Schema.Struct({
  id: Schema.String,
  email: Schema.String,
  name: Schema.String,
  createdAt: Schema.String, // Using String for simplicity (Date encoding handled separately)
})

// TypeScript type automatically inferred - no manual type definition needed!
type User = InferType<typeof UserSchema>
// Result: { id: string; email: string; name: string; createdAt: string }

console.log('✅ Example 1: Basic Type Inference')
console.log('   Type User automatically inferred from UserSchema')
console.log('   No manual type definitions required!\n')

// ============================================================================
// Example 2: Type-Safe Reference Resolver
// ============================================================================

const userEntity = createEntityBuilder('User', UserSchema, ['id'])
  .withTypeSafeReferenceResolver((ref, _context) => {
    // ref is automatically typed as { id: string }
    // TypeScript provides full autocomplete for ref.id
    // Return type is validated against UserSchema at compile time
    
    return Effect.succeed({
      id: ref.id,
      email: `user-${ref.id}@example.com`,
      name: 'John Doe',
      createdAt: new Date().toISOString(),
      // TypeScript will error if we:
      // - Add extra fields not in schema
      // - Miss required fields
      // - Use wrong types
    })
  })

console.log('✅ Example 2: Type-Safe Reference Resolver')
console.log('   Reference type automatically inferred: { id: string }')
console.log('   Return type validated against schema at compile time\n')

// ============================================================================
// Example 3: Type-Safe Field Resolver
// ============================================================================

const ProductSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  price: Schema.Number,
  description: Schema.optional(Schema.String),
})

const productEntity = createEntityBuilder('Product', ProductSchema, ['id'])
  .withTypeSafeFieldResolver('description', (product, _args, _context) => {
    // product is automatically typed as Product
    // Return type must be string | undefined (matching optional Schema.String)
    
    return Effect.succeed(product.description ?? 'No description available')
  })

console.log('✅ Example 3: Type-Safe Field Resolver')
console.log('   Field resolver return type validated at compile time')
console.log('   Optional fields handled correctly\n')

// ============================================================================
// Example 4: Reference Type Inference
// ============================================================================

// Infer reference type containing only key fields
type UserReference = InferReference<typeof UserSchema, ['id']>
// Result: { id: string }

const userRef: UserReference = {
  id: '123',
  // Only id is required - email, name, createdAt are not in reference type
}

console.log('✅ Example 4: Reference Type Inference')
console.log('   Reference type contains only key fields:', userRef)
console.log('   Type-safe entity resolution across subgraphs\n')

// ============================================================================
// Example 5: Schema Evolution with Breaking Change Detection
// ============================================================================

// Original schema
const OriginalUserSchema = Schema.Struct({
  id: Schema.String,
  email: Schema.String,
})

// Evolved schema - add new required field
const EvolvedUserSchema = Schema.Struct({
  id: Schema.String,
  email: Schema.String,
  name: Schema.String, // New required field
})

console.log('✅ Example 5: Schema Evolution')
console.log('   When schema changes, TypeScript immediately flags breaking changes')
console.log('   All resolvers must be updated to match new schema structure')
console.log('   No runtime surprises - caught at compile time!\n')

// ============================================================================
// Example 6: Complex Nested Types
// ============================================================================

const AddressSchema = Schema.Struct({
  street: Schema.String,
  city: Schema.String,
  zipCode: Schema.String,
})

const OrderSchema = Schema.Struct({
  id: Schema.String,
  userId: Schema.String,
  shippingAddress: AddressSchema,
  items: Schema.Array(Schema.String),
})

type Order = InferType<typeof OrderSchema>
// Result: {
//   id: string;
//   userId: string;
//   shippingAddress: { street: string; city: string; zipCode: string };
//   items: string[];
// }

const order: Order = {
  id: 'order-123',
  userId: 'user-456',
  shippingAddress: {
    street: '123 Main St',
    city: 'Anytown',
    zipCode: '12345',
  },
  items: ['item-1', 'item-2'],
}

console.log('✅ Example 6: Complex Nested Types')
console.log('   Nested Structs and Arrays automatically inferred')
console.log('   Full type safety for complex data structures\n')

// ============================================================================
// Summary
// ============================================================================

console.log('🎉 Type Inference Features Summary:')
console.log('   ✅ Automatic TypeScript type derivation from Effect Schema')
console.log('   ✅ Compile-time validation of resolver return types')
console.log('   ✅ Type-safe reference resolvers with autocomplete')
console.log('   ✅ Breaking change detection when schemas evolve')
console.log('   ✅ Zero manual type definitions required')
console.log('   ✅ Full IDE autocomplete support')
console.log('   ✅ Zero runtime overhead (compile-time only)')

